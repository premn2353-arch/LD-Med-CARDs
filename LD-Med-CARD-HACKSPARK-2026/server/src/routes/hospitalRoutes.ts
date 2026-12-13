import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { db } from '../config/database.ts';
import { authenticate, authorizeRoles, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createAuditLog,
  createNotification,
  expireElapsedConsents,
  getActiveConsent,
  isValidEmail,
  mapRecordCategoryToConsentCategory,
  parseBoundedHours,
  sanitizeConsentCategories,
} from '../services/helpers.ts';
import type { ConsentCategory, StaffPermission } from '../types/domain.ts';

const router = Router();
router.use(authenticate, authorizeRoles('hospital'));

router.get('/dashboard', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.hospitalProfiles.findOne({ userId: user.id });
  const departments = await db.departments.find({ hospitalId: user.id });
  const doctorProfiles = await db.doctorProfiles.find({ hospitalId: user.id });
  const appointments = (await db.appointments.find({ hospitalId: user.id })).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const consents = (
    await expireElapsedConsents(await db.consents.find({ requesterId: user.id }))
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const staff = await db.hospitalStaff.find({ hospitalId: user.id });

  const today = new Date().toISOString().slice(0, 10);

  res.json({
    user: sanitizeUser(user),
    profile,
    summary: {
      totalDoctors: doctorProfiles.length,
      verifiedDoctors: doctorProfiles.filter((d) => d.verificationStatus === 'verified').length,
      totalDepartments: departments.length,
      totalStaff: staff.length,
      todayAppointments: appointments.filter((a) => a.date === today && a.status !== 'cancelled').length,
      totalAppointments: appointments.length,
      activeConsents: consents.filter((c) => c.status === 'approved').length,
      pendingConsents: consents.filter((c) => c.status === 'pending').length,
    },
    recentAppointments: appointments.slice(0, 6),
    departments: departments.slice(0, 6),
    recentConsents: consents.slice(0, 5),
  });
});

router.get('/profile', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.hospitalProfiles.findOne({ userId: user.id });
  res.json({ user: sanitizeUser(user), profile });
});

router.put('/profile', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.hospitalProfiles.findOne({ userId: user.id });
  if (!profile) {
    res.status(404).json({ error: 'Hospital profile not found.' });
    return;
  }

  const { hospitalName, address, city, phone, website, emergencyPhone, bedCapacity } = req.body as Record<string, any>;
  const updatedUser = await db.users.updateById(user.id, {
    fullName: hospitalName ? String(hospitalName).trim() : user.fullName,
    phone: phone ? String(phone).trim() : user.phone,
  });
  const updatedProfile = await db.hospitalProfiles.updateById(profile.id, {
    hospitalName: hospitalName ? String(hospitalName).trim() : profile.hospitalName,
    address: address ? String(address).trim() : profile.address,
    city: city ? String(city).trim() : profile.city,
    phone: phone ? String(phone).trim() : profile.phone,
    website: website !== undefined ? String(website).trim() : profile.website,
    emergencyPhone: emergencyPhone !== undefined ? String(emergencyPhone).trim() : profile.emergencyPhone,
    bedCapacity: bedCapacity !== undefined ? Number(bedCapacity) : profile.bedCapacity,
  });

  res.json({ user: updatedUser ? sanitizeUser(updatedUser) : sanitizeUser(user), profile: updatedProfile });
});

// Hospital Doctors management
router.get('/doctors', async (req: AuthenticatedRequest, res) => {
  const doctorProfiles = await db.doctorProfiles.find({ hospitalId: req.user!.id });
  const users = await db.users.find({ role: 'doctor' });
  const userMap = new Map(users.map((u) => [u.id, u]));

  const doctors = doctorProfiles
    .map((dp) => {
      const u = userMap.get(dp.userId);
      if (!u) return null;
      return {
        ...dp,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        status: u.status,
      };
    })
    .filter(Boolean);

  res.json({ doctors });
});

router.post('/doctors', async (req: AuthenticatedRequest, res) => {
  const hospUser = req.user!;
  const hospProfile = await db.hospitalProfiles.findOne({ userId: hospUser.id });
  const { fullName, email, phone, password, qualification, specialization, registrationNumber, department, consultationFee } =
    req.body as Record<string, any>;

  if (!fullName || !email || !isValidEmail(String(email)) || !password || String(password).length < 8) {
    res.status(400).json({ error: 'Valid doctor name, email, and initial password (min 8 chars) are required.' });
    return;
  }
  if (!qualification || !specialization || !registrationNumber) {
    res.status(400).json({ error: 'Qualification, specialization, and registration number are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (await db.users.findOne({ email: normalizedEmail })) {
    res.status(409).json({ error: 'A user with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const docUserId = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(String(password), 10);

  await db.users.create({
    id: docUserId,
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'doctor',
    phone: phone ? String(phone).trim() : '',
    status: 'active',
    verificationStatus: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  const doctorProfile = await db.doctorProfiles.create({
    id: crypto.randomUUID(),
    userId: docUserId,
    qualification: String(qualification).trim(),
    specialization: String(specialization).trim(),
    registrationNumber: String(registrationNumber).trim(),
    hospitalId: hospUser.id,
    hospitalAffiliation: hospProfile?.hospitalName || hospUser.fullName,
    department: department ? String(department).trim() : undefined,
    consultationFee: consultationFee ? Number(consultationFee) : 700,
    availableSlots: ['09:30 AM', '11:00 AM', '02:00 PM', '04:00 PM'],
    verificationStatus: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog({
    actorId: hospUser.id,
    actorName: hospUser.fullName,
    actorRole: 'hospital',
    action: 'HOSPITAL_DOCTOR_ONBOARDED',
    resourceType: 'DoctorProfile',
    resourceId: doctorProfile.id,
    details: `Hospital added affiliated doctor ${fullName} (${specialization}).`,
    ipAddress: req.ip,
  });

  res.status(201).json({ doctor: { ...doctorProfile, fullName, email: normalizedEmail, phone } });
});

// Departments CRUD
router.get('/departments', async (req: AuthenticatedRequest, res) => {
  const departments = await db.departments.find({ hospitalId: req.user!.id });
  res.json({ departments });
});

router.post('/departments', async (req: AuthenticatedRequest, res) => {
  const { name, headDoctorName, description, floorOrWing } = req.body as Record<string, any>;
  if (!name || String(name).trim().length < 2) {
    res.status(400).json({ error: 'Department name is required.' });
    return;
  }
  const now = new Date().toISOString();
  const department = await db.departments.create({
    id: crypto.randomUUID(),
    hospitalId: req.user!.id,
    name: String(name).trim(),
    headDoctorName: headDoctorName ? String(headDoctorName).trim() : undefined,
    description: description ? String(description).trim() : undefined,
    floorOrWing: floorOrWing ? String(floorOrWing).trim() : undefined,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  res.status(201).json({ department });
});

router.delete('/departments/:id', async (req: AuthenticatedRequest, res) => {
  const dept = await db.departments.findById(req.params.id);
  if (!dept || dept.hospitalId !== req.user!.id) {
    res.status(404).json({ error: 'Department not found.' });
    return;
  }
  await db.departments.deleteById(dept.id);
  res.json({ message: 'Department removed.' });
});

// Hospital Appointments
router.get('/appointments', async (req: AuthenticatedRequest, res) => {
  const appointments = (await db.appointments.find({ hospitalId: req.user!.id })).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  res.json({ appointments });
});

// Hospital Access Requests (strictly requires patient consent — never exposes unauthorized records)
router.get('/access-requests', async (req: AuthenticatedRequest, res) => {
  const consents = (
    await expireElapsedConsents(await db.consents.find({ requesterId: req.user!.id }))
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ consents });
});

router.post('/access-requests', async (req: AuthenticatedRequest, res) => {
  const hospUser = req.user!;
  const hospProfile = await db.hospitalProfiles.findOne({ userId: hospUser.id });
  const { mediId, categories, purpose, durationHours } = req.body as {
    mediId?: string;
    categories?: ConsentCategory[];
    purpose?: string;
    durationHours?: number;
  };

  const validCategories = sanitizeConsentCategories(categories);
  if (!mediId || validCategories.length === 0 || !purpose || !String(purpose).trim()) {
    res.status(400).json({ error: 'Patient Medi-ID, valid categories, and purpose are required.' });
    return;
  }

  const boundedDuration = parseBoundedHours(durationHours, 72, 1, 720);
  if (boundedDuration === null) {
    res.status(400).json({ error: 'Consent duration must be between 1 and 720 hours.' });
    return;
  }

  const patientProfile = await db.patientProfiles.findOne({ mediId: String(mediId).trim().toUpperCase() });
  if (!patientProfile) {
    res.status(404).json({ error: `No patient found with Medi-ID ${mediId}.` });
    return;
  }
  const patientUser = await db.users.findById(patientProfile.userId);
  if (!patientUser) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }

  const now = new Date().toISOString();
  const consent = await db.consents.create({
    id: crypto.randomUUID(),
    patientId: patientUser.id,
    patientName: patientUser.fullName,
    patientMediId: patientProfile.mediId,
    requesterId: hospUser.id,
    requesterRole: 'hospital',
    requesterName: hospProfile?.hospitalName || hospUser.fullName,
    requesterDetail: `Hospital Institution · ${hospProfile?.city || 'Verified Facility'}`,
    requestedCategories: validCategories,
    approvedCategories: [],
    purpose: String(purpose).trim(),
    status: 'pending',
    durationHours: boundedDuration,
    createdAt: now,
    updatedAt: now,
  });

  await createNotification({
    userId: patientUser.id,
    type: 'consent',
    title: 'Hospital Record Access Request',
    message: `${consent.requesterName} requested access to ${validCategories.join(', ').replace(/_/g, ' ')}.`,
    link: '/patient/consents',
  });

  res.status(201).json({ consent });
});

// Consent-Enforced Authorized Patient Information Viewer for Hospitals
router.get('/patients/:patientId', async (req: AuthenticatedRequest, res) => {
  const hospUser = req.user!;
  const patientId = req.params.patientId;

  const activeConsent = await getActiveConsent(hospUser.id, patientId);
  if (!activeConsent) {
    res.status(403).json({
      error: 'Access Denied: No active patient-approved consent exists for this hospital.',
    });
    return;
  }

  const patientUser = await db.users.findById(patientId);
  const patientProfile = await db.patientProfiles.findOne({ userId: patientId });
  if (!patientUser || !patientProfile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }

  const cats = new Set(activeConsent.approvedCategories);
  const allRecords = await db.medicalRecords.find({ patientId });
  const records = allRecords
    .filter((r) => cats.has(mapRecordCategoryToConsentCategory(r.category)))
    .sort((a, b) => b.recordDate.localeCompare(a.recordDate));

  const prescriptions = cats.has('prescriptions')
    ? (await db.prescriptions.find({ patientId })).sort((a, b) => b.prescriptionDate.localeCompare(a.prescriptionDate))
    : [];
  const allergies = cats.has('allergies') ? await db.allergies.find({ patientId }) : [];
  const medications = cats.has('medications') ? await db.medications.find({ patientId }) : [];

  await createAuditLog({
    actorId: hospUser.id,
    actorName: hospUser.fullName,
    actorRole: 'hospital',
    action: 'HOSPITAL_VIEWED_AUTHORIZED_PATIENT',
    resourceType: 'PatientProfile',
    resourceId: patientProfile.id,
    patientId,
    patientMediId: patientProfile.mediId,
    details: `Hospital accessed authorized patient categories: ${activeConsent.approvedCategories.join(', ')}.`,
    ipAddress: req.ip,
  });

  res.json({
    consent: activeConsent,
    patient: {
      id: patientUser.id,
      fullName: patientUser.fullName,
      phone: patientUser.phone,
      mediId: patientProfile.mediId,
      dateOfBirth: patientProfile.dateOfBirth,
      gender: patientProfile.gender,
      bloodGroup: patientProfile.bloodGroup,
      criticalMedicalInfo: patientProfile.criticalMedicalInfo,
      emergencyContactName: patientProfile.emergencyContactName,
      emergencyContactPhone: patientProfile.emergencyContactPhone,
    },
    records,
    prescriptions,
    allergies,
    medications,
  });
});

// Hospital Staff & Permissions Management
const ALLOWED_STAFF_PERMISSIONS = new Set<StaffPermission>([
  'view_authorized_records',
  'manage_appointments',
  'manage_departments',
  'request_consent',
  'view_reports',
]);

router.get('/staff', async (req: AuthenticatedRequest, res) => {
  const staff = (await db.hospitalStaff.find({ hospitalId: req.user!.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  res.json({ staff });
});

router.post('/staff', async (req: AuthenticatedRequest, res) => {
  const { fullName, email, roleTitle, department, permissions } = req.body as Record<string, any>;
  if (!fullName || !email || !isValidEmail(String(email)) || !roleTitle || !department) {
    res.status(400).json({ error: 'Staff name, valid email, role title, and department are required.' });
    return;
  }

  const validPermissions = Array.isArray(permissions)
    ? (permissions.filter((p) => ALLOWED_STAFF_PERMISSIONS.has(p)) as StaffPermission[])
    : [];

  if (validPermissions.length === 0) {
    res.status(400).json({ error: 'Select at least one staff permission scope.' });
    return;
  }

  const now = new Date().toISOString();
  const created = await db.hospitalStaff.create({
    id: crypto.randomUUID(),
    hospitalId: req.user!.id,
    fullName: String(fullName).trim(),
    email: String(email).trim().toLowerCase(),
    roleTitle: String(roleTitle).trim(),
    department: String(department).trim(),
    permissions: validPermissions,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'hospital',
    action: 'HOSPITAL_STAFF_ADDED',
    resourceType: 'HospitalStaff',
    resourceId: created.id,
    details: `Added hospital staff member ${created.fullName} (${created.roleTitle}) with permissions [${validPermissions.join(', ')}].`,
    ipAddress: req.ip,
  });

  res.status(201).json({ staffMember: created });
});

router.put('/staff/:id', async (req: AuthenticatedRequest, res) => {
  const existing = await db.hospitalStaff.findById(req.params.id);
  if (!existing || existing.hospitalId !== req.user!.id) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }

  const patch: Record<string, any> = {};
  if (Array.isArray(req.body.permissions)) {
    const valid = req.body.permissions.filter((p: any) => ALLOWED_STAFF_PERMISSIONS.has(p));
    if (valid.length > 0) patch.permissions = valid;
  }
  if (req.body.status === 'active' || req.body.status === 'inactive') {
    patch.status = req.body.status;
  }
  if (req.body.roleTitle) patch.roleTitle = String(req.body.roleTitle).trim();
  if (req.body.department) patch.department = String(req.body.department).trim();

  const updated = await db.hospitalStaff.updateById(existing.id, patch);

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'hospital',
    action: 'HOSPITAL_STAFF_UPDATED',
    resourceType: 'HospitalStaff',
    resourceId: existing.id,
    details: `Updated staff permissions/status for ${existing.fullName}.`,
    ipAddress: req.ip,
  });

  res.json({ staffMember: updated });
});

router.delete('/staff/:id', async (req: AuthenticatedRequest, res) => {
  const existing = await db.hospitalStaff.findById(req.params.id);
  if (!existing || existing.hospitalId !== req.user!.id) {
    res.status(404).json({ error: 'Staff member not found.' });
    return;
  }
  await db.hospitalStaff.deleteById(existing.id);
  res.json({ message: 'Staff member removed.' });
});

// Hospital Activity Reports (real DB analytics)
router.get('/reports', async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const appointments = await db.appointments.find({ hospitalId: userId });
  const doctors = await db.doctorProfiles.find({ hospitalId: userId });
  const departments = await db.departments.find({ hospitalId: userId });
  const consents = await expireElapsedConsents(await db.consents.find({ requesterId: userId }));

  const byStatus = appointments.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  const bySpec = appointments.reduce<Record<string, number>>((acc, a) => {
    acc[a.specialization] = (acc[a.specialization] || 0) + 1;
    return acc;
  }, {});

  res.json({
    metrics: {
      totalAppointments: appointments.length,
      appointmentsByStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
      appointmentsBySpecialization: Object.entries(bySpec).map(([specialization, count]) => ({
        specialization,
        count,
      })),
      totalDoctors: doctors.length,
      totalDepartments: departments.length,
      consentsApproved: consents.filter((c) => c.status === 'approved').length,
      consentsPending: consents.filter((c) => c.status === 'pending').length,
    },
  });
});

export default router;
