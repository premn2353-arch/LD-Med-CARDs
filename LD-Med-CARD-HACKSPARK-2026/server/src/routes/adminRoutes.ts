import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { db, getDatabaseEngine } from '../config/database.ts';
import { authenticate, authorizeRoles, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.ts';
import { createAuditLog, createNotification, isValidEmail } from '../services/helpers.ts';

const router = Router();

// ==========================================
// PUBLIC ENDPOINTS (NO AUTH)
// ==========================================

router.get('/public/stats', async (_req, res) => {
  const [patients, doctors, hospitals, records, consents] = await Promise.all([
    db.patientProfiles.count(),
    db.doctorProfiles.count({ verificationStatus: 'verified' }),
    db.hospitalProfiles.count({ verificationStatus: 'verified' }),
    db.medicalRecords.count(),
    db.consents.count({ status: 'approved' }),
  ]);
  res.json({
    patients,
    verifiedDoctors: doctors,
    verifiedHospitals: hospitals,
    medicalRecords: records,
    activeConsents: consents,
    databaseEngine: getDatabaseEngine(),
  });
});

router.post('/public/contact', async (req, res) => {
  const { name, email, organization, message } = req.body as Record<string, any>;
  if (!name || !email || !isValidEmail(String(email)) || !message || String(message).trim().length < 5) {
    res.status(400).json({ error: 'Valid name, email address, and message are required.' });
    return;
  }
  const inquiry = await db.contactInquiries.create({
    id: crypto.randomUUID(),
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    organization: organization ? String(organization).trim() : '',
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ message: 'Thank you. Your inquiry has been received.', inquiry });
});

router.get('/project/download-zip', (_req, res) => {
  const fileName = 'LD-Med-CARD-HACKSPARK-2026.zip';
  const zipPath = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(zipPath)) {
    res.status(404).json({ error: 'Project archive is being prepared. Run npm run build:zip.' });
    return;
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  fs.createReadStream(zipPath).pipe(res);
});

// ==========================================
// ADMINISTRATOR ROUTES (ADMIN ROLE ONLY)
// ==========================================

const admin = Router();
admin.use(authenticate, authorizeRoles('admin'));

admin.get('/dashboard', async (_req, res) => {
  const [
    users,
    patients,
    doctors,
    hospitals,
    records,
    prescriptions,
    appointments,
    consents,
    auditLogs,
    emergencyTokens,
  ] = await Promise.all([
    db.users.find(),
    db.patientProfiles.find(),
    db.doctorProfiles.find(),
    db.hospitalProfiles.find(),
    db.medicalRecords.find(),
    db.prescriptions.find(),
    db.appointments.find(),
    db.consents.find(),
    db.auditLogs.find(),
    db.emergencyTokens.find(),
  ]);

  const pendingDoctors = doctors.filter((d) => d.verificationStatus === 'pending').length;
  const pendingHospitals = hospitals.filter((h) => h.verificationStatus === 'pending').length;

  // Compute real charts strictly from database records
  const recordsByCategoryMap = records.reduce<Record<string, number>>((acc, r) => {
    const label = r.category.replace(/_/g, ' ');
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});

  const consentsByStatusMap = consents.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {});

  const usersByRole = [
    { role: 'Patients', count: users.filter((u) => u.role === 'patient').length },
    { role: 'Doctors', count: users.filter((u) => u.role === 'doctor').length },
    { role: 'Hospitals', count: users.filter((u) => u.role === 'hospital').length },
    { role: 'Admins', count: users.filter((u) => u.role === 'admin').length },
  ];

  const recentActivity = [...auditLogs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);

  res.json({
    metrics: {
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      verifiedDoctors: doctors.filter((d) => d.verificationStatus === 'verified').length,
      totalHospitals: hospitals.length,
      verifiedHospitals: hospitals.filter((h) => h.verificationStatus === 'verified').length,
      totalRecords: records.length,
      totalPrescriptions: prescriptions.length,
      totalAppointments: appointments.length,
      pendingVerifications: pendingDoctors + pendingHospitals,
      activeConsents: consents.filter((c) => c.status === 'approved').length,
      pendingConsents: consents.filter((c) => c.status === 'pending').length,
      activeEmergencyQRs: emergencyTokens.filter((t) => t.status === 'active').length,
    },
    charts: {
      usersByRole,
      recordsByCategory: Object.entries(recordsByCategoryMap).map(([category, count]) => ({
        category,
        count,
      })),
      consentsByStatus: Object.entries(consentsByStatusMap).map(([status, count]) => ({
        status,
        count,
      })),
    },
    recentActivity,
  });
});

admin.get('/users', async (req, res) => {
  const roleFilter = req.query.role ? String(req.query.role) : undefined;
  const users = await db.users.find();
  const [patients, doctors, hospitals] = await Promise.all([
    db.patientProfiles.find(),
    db.doctorProfiles.find(),
    db.hospitalProfiles.find(),
  ]);

  const patMap = new Map(patients.map((p) => [p.userId, p]));
  const docMap = new Map(doctors.map((d) => [d.userId, d]));
  const hospMap = new Map(hospitals.map((h) => [h.userId, h]));

  const filtered = roleFilter && roleFilter !== 'all' ? users.filter((u) => u.role === roleFilter) : users;

  const enriched = filtered
    .map((u) => ({
      ...sanitizeUser(u),
      profile:
        u.role === 'patient'
          ? patMap.get(u.id) || null
          : u.role === 'doctor'
            ? docMap.get(u.id) || null
            : u.role === 'hospital'
              ? hospMap.get(u.id) || null
              : null,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ users: enriched });
});

admin.put('/users/:id/status', async (req: AuthenticatedRequest, res) => {
  const target = await db.users.findById(req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (target.id === req.user!.id) {
    res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
    return;
  }
  const status = req.body.status === 'suspended' ? 'suspended' : 'active';
  const updated = await db.users.updateById(target.id, { status });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'admin',
    action: status === 'suspended' ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_ACTIVATED',
    resourceType: 'User',
    resourceId: target.id,
    details: `Set account status of ${target.email} (${target.role}) to ${status}.`,
    ipAddress: req.ip,
  });

  res.json({ user: updated ? sanitizeUser(updated) : null });
});

admin.put('/users/:id/role', async (req: AuthenticatedRequest, res) => {
  const target = await db.users.findById(req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (target.id === req.user!.id) {
    res.status(400).json({ error: 'You cannot change your own administrator role.' });
    return;
  }
  const allowedRoles = ['patient', 'doctor', 'hospital', 'admin'] as const;
  const nextRole = req.body.role;
  if (!allowedRoles.includes(nextRole)) {
    res.status(400).json({ error: 'Invalid target role.' });
    return;
  }
  const updated = await db.users.updateById(target.id, { role: nextRole });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'admin',
    action: 'USER_ROLE_UPDATED',
    resourceType: 'User',
    resourceId: target.id,
    details: `Changed role of ${target.email} from ${target.role} to ${nextRole}.`,
    ipAddress: req.ip,
  });

  res.json({ user: updated ? sanitizeUser(updated) : null });
});

admin.get('/verifications', async (_req, res) => {
  const [users, doctors, hospitals] = await Promise.all([
    db.users.find(),
    db.doctorProfiles.find(),
    db.hospitalProfiles.find(),
  ]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  const doctorRequests = doctors.map((d) => ({
    id: d.userId,
    profileId: d.id,
    entityType: 'doctor',
    name: userMap.get(d.userId)?.fullName || 'Unknown Doctor',
    email: userMap.get(d.userId)?.email || '',
    registrationNumber: d.registrationNumber,
    detail: `${d.qualification} · ${d.specialization} · ${d.hospitalAffiliation}`,
    verificationStatus: d.verificationStatus,
    createdAt: d.createdAt,
  }));

  const hospitalRequests = hospitals.map((h) => ({
    id: h.userId,
    profileId: h.id,
    entityType: 'hospital',
    name: h.hospitalName,
    email: h.email,
    registrationNumber: h.registrationNumber,
    detail: `${h.city} · ${h.address}`,
    verificationStatus: h.verificationStatus,
    createdAt: h.createdAt,
  }));

  const all = [...doctorRequests, ...hospitalRequests].sort((a, b) => {
    if (a.verificationStatus === 'pending' && b.verificationStatus !== 'pending') return -1;
    if (b.verificationStatus === 'pending' && a.verificationStatus !== 'pending') return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  res.json({ verifications: all });
});

admin.put('/verification/:id', async (req: AuthenticatedRequest, res) => {
  const targetUserId = req.params.id;
  const decision = req.body.status === 'rejected' ? 'rejected' : 'verified';
  const targetUser = await db.users.findById(targetUserId);
  if (!targetUser) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const now = new Date().toISOString();
  await db.users.updateById(targetUserId, { verificationStatus: decision });

  if (targetUser.role === 'doctor') {
    const dp = await db.doctorProfiles.findOne({ userId: targetUserId });
    if (dp) {
      await db.doctorProfiles.updateById(dp.id, {
        verificationStatus: decision,
        verifiedBy: req.user!.id,
        verifiedAt: now,
      });
    }
  } else if (targetUser.role === 'hospital') {
    const hp = await db.hospitalProfiles.findOne({ userId: targetUserId });
    if (hp) {
      await db.hospitalProfiles.updateById(hp.id, {
        verificationStatus: decision,
        verifiedBy: req.user!.id,
        verifiedAt: now,
      });
    }
  }

  await createNotification({
    userId: targetUserId,
    type: 'security',
    title: decision === 'verified' ? 'Account Credentials Verified' : 'Verification Declined',
    message:
      decision === 'verified'
        ? 'Your LD Med-CARD clinical credentials have been verified by a platform administrator.'
        : 'Your verification request was declined. Please review your registration details.',
  });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'admin',
    action: decision === 'verified' ? 'CREDENTIALS_VERIFIED' : 'CREDENTIALS_REJECTED',
    resourceType: targetUser.role === 'doctor' ? 'DoctorProfile' : 'HospitalProfile',
    resourceId: targetUserId,
    details: `${decision.toUpperCase()} ${targetUser.role} account ${targetUser.fullName} (${targetUser.email}).`,
    ipAddress: req.ip,
  });

  res.json({ message: `Account marked as ${decision}.`, verificationStatus: decision });
});

admin.get('/appointments', async (_req, res) => {
  const appointments = (await db.appointments.find()).sort((a, b) => b.date.localeCompare(a.date));
  res.json({ appointments });
});

admin.get('/audit-logs', async (req, res) => {
  const actionFilter = req.query.action ? String(req.query.action) : undefined;
  let logs = await db.auditLogs.find();
  if (actionFilter && actionFilter !== 'all') {
    logs = logs.filter((l) => l.action === actionFilter);
  }
  logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ logs: logs.slice(0, 200) });
});

admin.get('/settings', async (_req, res) => {
  const list = await db.platformSettings.find();
  res.json({
    settings: list[0] || {
      id: 'settings-default',
      defaultConsentDurationHours: 72,
      maxEmergencyTokenHours: 720,
      maxUploadSizeMb: 5,
      requireDoctorVerification: true,
      requireHospitalVerification: true,
      updatedAt: new Date().toISOString(),
    },
  });
});

admin.put('/settings', async (req: AuthenticatedRequest, res) => {
  const list = await db.platformSettings.find();
  const current = list[0];
  const patch = {
    defaultConsentDurationHours: Number(req.body.defaultConsentDurationHours) || 72,
    maxEmergencyTokenHours: Number(req.body.maxEmergencyTokenHours) || 720,
    maxUploadSizeMb: Number(req.body.maxUploadSizeMb) || 5,
    requireDoctorVerification: Boolean(req.body.requireDoctorVerification),
    requireHospitalVerification: Boolean(req.body.requireHospitalVerification),
    updatedAt: new Date().toISOString(),
  };
  const updated = current
    ? await db.platformSettings.updateById(current.id, patch)
    : await db.platformSettings.create({ id: 'settings-default', ...patch });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'admin',
    action: 'PLATFORM_SETTINGS_UPDATED',
    resourceType: 'PlatformSettings',
    resourceId: 'settings-default',
    details: `Updated consent default (${patch.defaultConsentDurationHours}h) and emergency token max (${patch.maxEmergencyTokenHours}h).`,
    ipAddress: req.ip,
  });

  res.json({ settings: updated });
});

router.use('/admin', admin);

export default router;
