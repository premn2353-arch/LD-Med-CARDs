import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../config/database.ts';
import { authenticate, authorizeRoles, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createAuditLog,
  createNotification,
  expireElapsedConsents,
  getActiveConsent,
  mapRecordCategoryToConsentCategory,
  parseBoundedHours,
  sanitizeConsentCategories,
} from '../services/helpers.ts';
import type { ConsentCategory } from '../types/domain.ts';

const router = Router();
router.use(authenticate, authorizeRoles('doctor'));

router.get('/dashboard', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.doctorProfiles.findOne({ userId: user.id });
  const consents = await expireElapsedConsents(await db.consents.find({ requesterId: user.id }));
  const activeConsents = consents.filter((c) => c.status === 'approved');
  const pendingConsents = consents.filter((c) => c.status === 'pending');

  const appointments = (await db.appointments.find({ doctorId: user.id })).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const today = new Date().toISOString().slice(0, 10);
  const todayAppointments = appointments.filter((a) => a.date === today && a.status !== 'cancelled');

  const prescriptions = (await db.prescriptions.find({ doctorId: user.id })).sort((a, b) =>
    b.prescriptionDate.localeCompare(a.prescriptionDate)
  );
  const notifications = (await db.notifications.find({ userId: user.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  // Recent records created by this doctor
  const authoredRecords = (await db.medicalRecords.find({ authoredByUserId: user.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  res.json({
    user: sanitizeUser(user),
    profile,
    summary: {
      authorizedPatients: new Set(activeConsents.map((c) => c.patientId)).size,
      todayAppointments: todayAppointments.length,
      totalUpcomingAppointments: appointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed').length,
      pendingAccessRequests: pendingConsents.length,
      totalPrescriptions: prescriptions.length,
    },
    todayAppointments,
    upcomingAppointments: appointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed').slice(0, 5),
    pendingConsents: pendingConsents.slice(0, 5),
    recentPrescriptions: prescriptions.slice(0, 5),
    recentRecords: authoredRecords.slice(0, 5),
    notifications: notifications.slice(0, 5),
  });
});

router.get('/profile', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.doctorProfiles.findOne({ userId: user.id });
  res.json({ user: sanitizeUser(user), profile });
});

router.put('/profile', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.doctorProfiles.findOne({ userId: user.id });
  if (!profile) {
    res.status(404).json({ error: 'Doctor profile not found.' });
    return;
  }

  const { fullName, phone, qualification, specialization, hospitalAffiliation, department, consultationFee, availableSlots, bio } =
    req.body as Record<string, any>;

  const updatedUser = await db.users.updateById(user.id, {
    fullName: fullName ? String(fullName).trim() : user.fullName,
    phone: phone !== undefined ? String(phone).trim() : user.phone,
  });

  const updatedProfile = await db.doctorProfiles.updateById(profile.id, {
    qualification: qualification ? String(qualification).trim() : profile.qualification,
    specialization: specialization ? String(specialization).trim() : profile.specialization,
    hospitalAffiliation: hospitalAffiliation ? String(hospitalAffiliation).trim() : profile.hospitalAffiliation,
    department: department !== undefined ? String(department).trim() : profile.department,
    consultationFee: consultationFee !== undefined ? Number(consultationFee) : profile.consultationFee,
    availableSlots: Array.isArray(availableSlots) ? availableSlots.map(String) : profile.availableSlots,
    bio: bio !== undefined ? String(bio).trim() : profile.bio,
  });

  res.json({ user: updatedUser ? sanitizeUser(updatedUser) : sanitizeUser(user), profile: updatedProfile });
});

// Search patient by Medi-ID — returns ONLY identity confirmation and consent status, NEVER clinical data!
router.get('/search', async (req: AuthenticatedRequest, res) => {
  const mediId = String(req.query.mediId || '').trim().toUpperCase();
  if (!mediId) {
    res.status(400).json({ error: 'Enter a patient Medi-ID (e.g., MP-2026-000101) to search.' });
    return;
  }

  const profile = await db.patientProfiles.findOne({ mediId });
  if (!profile) {
    res.status(404).json({ error: `No patient registered with Medi-ID ${mediId}.` });
    return;
  }

  const patientUser = await db.users.findById(profile.userId);
  if (!patientUser) {
    res.status(404).json({ error: 'Patient account not found.' });
    return;
  }

  const activeConsent = await getActiveConsent(req.user!.id, patientUser.id);
  const pendingConsent = await db.consents.findOne({
    requesterId: req.user!.id,
    patientId: patientUser.id,
    status: 'pending',
  });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'doctor',
    action: 'PATIENT_MEDI_ID_LOOKUP',
    resourceType: 'PatientProfile',
    resourceId: profile.id,
    patientId: patientUser.id,
    patientMediId: profile.mediId,
    details: `Looked up Medi-ID ${profile.mediId} (identity verification only; clinical records locked until consent).`,
    ipAddress: req.ip,
  });

  res.json({
    patient: {
      patientId: patientUser.id,
      fullName: patientUser.fullName,
      mediId: profile.mediId,
      gender: profile.gender,
      bloodGroup: activeConsent ? profile.bloodGroup : undefined,
      consentStatus: activeConsent ? 'approved' : pendingConsent ? 'pending' : 'none',
      activeConsent,
      pendingConsent,
    },
  });
});

// List patients where doctor holds active consent
router.get('/patients', async (req: AuthenticatedRequest, res) => {
  const consents = await db.consents.find({ requesterId: req.user!.id, status: 'approved' });
  const now = Date.now();
  const validConsents = [];
  for (const c of consents) {
    if (c.expiresAt && new Date(c.expiresAt).getTime() <= now) {
      await db.consents.updateById(c.id, { status: 'expired' });
      continue;
    }
    validConsents.push(c);
  }

  const seen = new Map<string, (typeof validConsents)[number]>();
  for (const c of validConsents) {
    if (!seen.has(c.patientId)) {
      seen.set(c.patientId, c);
    }
  }

  const authorizedPatients = [];
  for (const [patientId, consent] of seen.entries()) {
    const u = await db.users.findById(patientId);
    const p = await db.patientProfiles.findOne({ userId: patientId });
    if (u && p) {
      const allergies = consent.approvedCategories.includes('allergies')
        ? await db.allergies.find({ patientId })
        : [];
      authorizedPatients.push({
        patientId: u.id,
        fullName: u.fullName,
        mediId: p.mediId,
        dateOfBirth: p.dateOfBirth,
        gender: p.gender,
        bloodGroup: p.bloodGroup,
        consentId: consent.id,
        approvedCategories: consent.approvedCategories,
        expiresAt: consent.expiresAt,
        severeAllergiesCount: allergies.filter((a) => a.severity === 'severe' || a.severity === 'life_threatening').length,
      });
    }
  }

  res.json({ patients: authorizedPatients });
});

// Get authorized patient's records strictly filtered by approved consent categories
router.get('/patients/:patientId', async (req: AuthenticatedRequest, res) => {
  const doctor = req.user!;
  const { patientId } = req.params;

  const activeConsent = await getActiveConsent(doctor.id, patientId);
  if (!activeConsent) {
    res.status(403).json({
      error: 'Access denied. You do not hold active patient-approved consent for this patient.',
    });
    return;
  }

  const patientUser = await db.users.findById(patientId);
  const patientProfile = await db.patientProfiles.findOne({ userId: patientId });
  if (!patientUser || !patientProfile) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }

  const cats = activeConsent.approvedCategories;

  const allRecords = await db.medicalRecords.find({ patientId });
  const permittedRecords = allRecords
    .filter((r) => cats.includes(mapRecordCategoryToConsentCategory(r.category)))
    .sort((a, b) => b.recordDate.localeCompare(a.recordDate));

  const prescriptions = cats.includes('prescriptions')
    ? (await db.prescriptions.find({ patientId })).sort((a, b) => b.prescriptionDate.localeCompare(a.prescriptionDate))
    : [];

  const allergies = cats.includes('allergies') ? await db.allergies.find({ patientId }) : [];
  const medications = cats.includes('medications') ? await db.medications.find({ patientId }) : [];

  await createAuditLog({
    actorId: doctor.id,
    actorName: doctor.fullName,
    actorRole: 'doctor',
    action: 'AUTHORIZED_RECORDS_VIEWED',
    resourceType: 'PatientRecords',
    resourceId: activeConsent.id,
    patientId,
    patientMediId: patientProfile.mediId,
    details: `Viewed consented categories: ${cats.join(', ')}.`,
    ipAddress: req.ip,
  });

  res.json({
    patient: {
      patientId: patientUser.id,
      fullName: patientUser.fullName,
      email: patientUser.email,
      phone: patientUser.phone,
      mediId: patientProfile.mediId,
      dateOfBirth: patientProfile.dateOfBirth,
      gender: patientProfile.gender,
      bloodGroup: patientProfile.bloodGroup,
      emergencyContactName: patientProfile.emergencyContactName,
      emergencyContactPhone: patientProfile.emergencyContactPhone,
      criticalMedicalInfo: patientProfile.criticalMedicalInfo,
    },
    consent: activeConsent,
    records: permittedRecords,
    prescriptions,
    allergies,
    medications,
  });
});

// Doctor requests consent access to a patient via Medi-ID
router.post('/access-request', async (req: AuthenticatedRequest, res) => {
  const doctor = req.user!;
  const doctorProfile = await db.doctorProfiles.findOne({ userId: doctor.id });
  if (!doctorProfile) {
    res.status(400).json({ error: 'Doctor profile incomplete.' });
    return;
  }

  const { mediId, categories, purpose, durationHours } = req.body as {
    mediId?: string;
    categories?: ConsentCategory[];
    purpose?: string;
    durationHours?: number;
  };

  const validCategories = sanitizeConsentCategories(categories);
  if (!mediId || validCategories.length === 0 || !purpose || !String(purpose).trim()) {
    res.status(400).json({ error: 'Patient Medi-ID, at least one valid record category, and clinical purpose are required.' });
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
    res.status(404).json({ error: 'Patient account not found.' });
    return;
  }

  const now = new Date().toISOString();
  const consent = await db.consents.create({
    id: crypto.randomUUID(),
    patientId: patientUser.id,
    patientName: patientUser.fullName,
    patientMediId: patientProfile.mediId,
    requesterId: doctor.id,
    requesterRole: 'doctor',
    requesterName: doctor.fullName,
    requesterDetail: `${doctorProfile.specialization} · ${doctorProfile.hospitalAffiliation}`,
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
    title: 'New Record Access Request',
    message: `${doctor.fullName} (${doctorProfile.specialization}) requested access to ${validCategories.join(', ').replace(/_/g, ' ')}.`,
    link: '/patient/consents',
  });

  await createAuditLog({
    actorId: doctor.id,
    actorName: doctor.fullName,
    actorRole: 'doctor',
    action: 'CONSENT_REQUESTED',
    resourceType: 'Consent',
    resourceId: consent.id,
    patientId: patientUser.id,
    patientMediId: patientProfile.mediId,
    details: `Requested ${validCategories.join(', ')} for ${consent.durationHours}h — Purpose: ${consent.purpose}`,
    ipAddress: req.ip,
  });

  res.status(201).json({ consent });
});

// Doctor verifies or adds patient allergy when consented
router.post('/patients/:patientId/allergies', async (req: AuthenticatedRequest, res) => {
  const doctor = req.user!;
  const { patientId } = req.params;
  const activeConsent = await getActiveConsent(doctor.id, patientId, 'allergies');
  if (!activeConsent) {
    res.status(403).json({ error: 'Active patient consent for allergy records is required.' });
    return;
  }

  const { allergenName, severity, reaction, notes } = req.body as Record<string, any>;
  if (!allergenName || !severity || !reaction) {
    res.status(400).json({ error: 'Allergen name, severity, and reaction are required.' });
    return;
  }

  const now = new Date().toISOString();
  const allergy = await db.allergies.create({
    id: crypto.randomUUID(),
    patientId,
    allergenName: String(allergenName).trim(),
    severity,
    reaction: String(reaction).trim(),
    notes: notes ? String(notes).trim() : '',
    recordedDate: now.slice(0, 10),
    verificationStatus: 'clinically_verified',
    verifiedByDoctorName: doctor.fullName,
    createdAt: now,
    updatedAt: now,
  });

  res.status(201).json({ allergy });
});

// Doctor's own audit trail
router.get('/audit-logs', async (req: AuthenticatedRequest, res) => {
  const logs = (await db.auditLogs.find({ actorId: req.user!.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  res.json({ logs });
});

export default router;
