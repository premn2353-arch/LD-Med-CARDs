import { Router } from 'express';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { db } from '../config/database.ts';
import { authenticate, authorizeRoles, sanitizeUser, type AuthenticatedRequest } from '../middleware/auth.ts';
import { createAuditLog } from '../services/helpers.ts';

const router = Router();
router.use(authenticate, authorizeRoles('patient'));

router.get('/dashboard', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.patientProfiles.findOne({ userId: user.id });
  const records = (await db.medicalRecords.find({ patientId: user.id })).sort((a, b) =>
    b.recordDate.localeCompare(a.recordDate)
  );
  const prescriptions = (await db.prescriptions.find({ patientId: user.id })).sort((a, b) =>
    b.prescriptionDate.localeCompare(a.prescriptionDate)
  );
  const allergies = await db.allergies.find({ patientId: user.id });
  const medications = await db.medications.find({ patientId: user.id });
  const appointments = (await db.appointments.find({ patientId: user.id })).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const consents = (await db.consents.find({ patientId: user.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const notifications = (await db.notifications.find({ userId: user.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const tokens = await db.emergencyTokens.find({ patientId: user.id, status: 'active' });
  const activeToken = tokens.find((t) => new Date(t.expiresAt).getTime() > Date.now()) || null;

  const completionFields = [
    user.fullName,
    user.phone,
    profile?.dateOfBirth,
    profile?.gender,
    profile?.bloodGroup,
    profile?.address,
    profile?.emergencyContactName,
    profile?.emergencyContactPhone,
    profile?.criticalMedicalInfo,
  ];
  const filled = completionFields.filter((v) => Boolean(v && String(v).trim())).length;
  const profileCompletion = Math.round((filled / completionFields.length) * 100);

  res.json({
    user: sanitizeUser(user),
    profile,
    profileCompletion,
    summary: {
      totalRecords: records.length,
      totalPrescriptions: prescriptions.length,
      activeMedications: medications.filter((m) => m.active).length,
      allergiesCount: allergies.length,
      upcomingAppointments: appointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed').length,
      pendingConsents: consents.filter((c) => c.status === 'pending').length,
      activeConsents: consents.filter((c) => c.status === 'approved').length,
    },
    recentRecords: records.slice(0, 5),
    recentPrescriptions: prescriptions.slice(0, 4),
    upcomingAppointments: appointments.filter((a) => a.status === 'scheduled' || a.status === 'confirmed').slice(0, 4),
    allergies,
    pendingConsents: consents.filter((c) => c.status === 'pending'),
    recentNotifications: notifications.slice(0, 5),
    activeEmergencyToken: activeToken,
  });
});

router.get('/profile', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.patientProfiles.findOne({ userId: user.id });
  res.json({ user: sanitizeUser(user), profile });
});

router.put('/profile', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.patientProfiles.findOne({ userId: user.id });
  if (!profile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }

  const {
    fullName,
    phone,
    dateOfBirth,
    gender,
    bloodGroup,
    address,
    emergencyContactName,
    emergencyContactPhone,
    emergencyContactRelation,
    criticalMedicalInfo,
    emergencyInstructions,
  } = req.body as Record<string, any>;

  const updatedUser = await db.users.updateById(user.id, {
    fullName: fullName ? String(fullName).trim() : user.fullName,
    phone: phone !== undefined ? String(phone).trim() : user.phone,
  });

  const updatedProfile = await db.patientProfiles.updateById(profile.id, {
    dateOfBirth: dateOfBirth || profile.dateOfBirth,
    gender: gender !== undefined ? String(gender) : profile.gender,
    bloodGroup: bloodGroup !== undefined ? String(bloodGroup) : profile.bloodGroup,
    address: address !== undefined ? String(address).trim() : profile.address,
    emergencyContactName:
      emergencyContactName !== undefined ? String(emergencyContactName).trim() : profile.emergencyContactName,
    emergencyContactPhone:
      emergencyContactPhone !== undefined ? String(emergencyContactPhone).trim() : profile.emergencyContactPhone,
    emergencyContactRelation:
      emergencyContactRelation !== undefined
        ? String(emergencyContactRelation).trim()
        : profile.emergencyContactRelation,
    criticalMedicalInfo:
      criticalMedicalInfo !== undefined ? String(criticalMedicalInfo).trim() : profile.criticalMedicalInfo,
    emergencyInstructions:
      emergencyInstructions !== undefined ? String(emergencyInstructions).trim() : profile.emergencyInstructions,
  });

  await createAuditLog({
    actorId: user.id,
    actorName: updatedUser?.fullName || user.fullName,
    actorRole: 'patient',
    action: 'PATIENT_PROFILE_UPDATED',
    resourceType: 'PatientProfile',
    resourceId: profile.id,
    patientId: user.id,
    patientMediId: profile.mediId,
    details: 'Updated personal and emergency contact profile details.',
    ipAddress: req.ip,
  });

  res.json({ user: updatedUser ? sanitizeUser(updatedUser) : sanitizeUser(user), profile: updatedProfile });
});

router.get('/medi-id', async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.patientProfiles.findOne({ userId: user.id });
  if (!profile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }

  // Only embed active revocable emergency token URL or neutral Medi-ID reference — NEVER private medical history
  const activeTokens = await db.emergencyTokens.find({ patientId: user.id, status: 'active' });
  const activeToken = activeTokens.find((t) => new Date(t.expiresAt).getTime() > Date.now());

  const origin = `${req.protocol}://${req.get('host')}`;
  const qrPayload = activeToken
    ? `${origin}/emergency/${activeToken.token}`
    : JSON.stringify({ mediId: profile.mediId, type: 'LD-MED-CARD-ID', notice: 'Patient consent required for record access' });

  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 1,
    color: { dark: '#0F172A', light: '#FFFFFF' },
  });

  res.json({
    card: {
      fullName: user.fullName,
      mediId: profile.mediId,
      dateOfBirth: profile.dateOfBirth,
      gender: profile.gender || '',
      bloodGroup: profile.bloodGroup || 'Not Specified',
      emergencyContactName: profile.emergencyContactName,
      emergencyContactPhone: profile.emergencyContactPhone,
      cardIssuedAt: profile.cardIssuedAt,
      hasActiveEmergencyQr: Boolean(activeToken),
      emergencyUrl: activeToken ? `/emergency/${activeToken.token}` : null,
      qrDataUrl,
    },
  });
});

router.get('/records', async (req: AuthenticatedRequest, res) => {
  const category = req.query.category ? String(req.query.category) : undefined;
  let records = await db.medicalRecords.find({ patientId: req.user!.id });
  if (category && category !== 'all') {
    records = records.filter((r) => r.category === category);
  }
  records.sort((a, b) => b.recordDate.localeCompare(a.recordDate));
  res.json({ records });
});

// Unified Chronological Medical History Timeline
router.get('/timeline', async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const typeFilter = req.query.type ? String(req.query.type) : 'all';

  const [records, prescriptions, allergies, medications] = await Promise.all([
    db.medicalRecords.find({ patientId: userId }),
    db.prescriptions.find({ patientId: userId }),
    db.allergies.find({ patientId: userId }),
    db.medications.find({ patientId: userId }),
  ]);

  const events = [
    ...records.map((r) => ({
      id: `rec-${r.id}`,
      sourceId: r.id,
      eventType: 'record' as const,
      category: r.category,
      title: r.title,
      subtitle: [r.doctorName, r.hospitalName].filter(Boolean).join(' · ') || 'Personal Health Entry',
      description: r.description,
      date: r.recordDate,
      verified: r.isClinicallyVerified,
      hasAttachment: Boolean(r.attachment),
      attachmentName: r.attachment?.originalName,
    })),
    ...prescriptions.map((rx) => ({
      id: `rx-${rx.id}`,
      sourceId: rx.id,
      eventType: 'prescription' as const,
      category: 'prescription',
      title: `Digital Prescription: ${rx.diagnosis}`,
      subtitle: `${rx.doctorName}${rx.hospitalName ? ` · ${rx.hospitalName}` : ''}`,
      description: `${rx.medications.map((m) => `${m.medicineName} (${m.dosage}, ${m.frequency})`).join('; ')}${rx.clinicalNotes ? ` — ${rx.clinicalNotes}` : ''}`,
      date: rx.prescriptionDate,
      verified: true,
      hasAttachment: false,
    })),
    ...allergies.map((a) => ({
      id: `alg-${a.id}`,
      sourceId: a.id,
      eventType: 'allergy' as const,
      category: 'allergy',
      title: `Allergy Alert: ${a.allergenName}`,
      subtitle: `Severity: ${a.severity.replace('_', ' ')}${a.verifiedByDoctorName ? ` · Verified by ${a.verifiedByDoctorName}` : ''}`,
      description: `${a.reaction}${a.notes ? ` — ${a.notes}` : ''}`,
      date: a.recordedDate,
      verified: a.verificationStatus === 'clinically_verified',
      severity: a.severity,
      hasAttachment: false,
    })),
    ...medications.map((m) => ({
      id: `med-${m.id}`,
      sourceId: m.id,
      eventType: 'medication' as const,
      category: 'medication',
      title: `${m.medicineName} (${m.dosage})`,
      subtitle: `${m.frequency} · ${m.active ? 'Active Treatment' : 'Completed'}${m.prescribingDoctor ? ` · ${m.prescribingDoctor}` : ''}`,
      description: m.instructions || 'Active medication tracked in patient profile.',
      date: m.startDate,
      verified: m.source === 'prescription',
      hasAttachment: false,
    })),
  ];

  const filtered =
    typeFilter && typeFilter !== 'all'
      ? events.filter((e) => e.eventType === typeFilter || e.category === typeFilter)
      : events;

  filtered.sort((a, b) => b.date.localeCompare(a.date));

  res.json({
    timeline: filtered,
    counts: {
      total: events.length,
      records: records.length,
      prescriptions: prescriptions.length,
      allergies: allergies.length,
      medications: medications.length,
    },
  });
});

// Allergies CRUD
router.get('/allergies', async (req: AuthenticatedRequest, res) => {
  const allergies = await db.allergies.find({ patientId: req.user!.id });
  res.json({ allergies });
});

router.post('/allergies', async (req: AuthenticatedRequest, res) => {
  const { allergenName, severity, reaction, notes, recordedDate } = req.body as Record<string, any>;
  if (!allergenName || !severity || !reaction) {
    res.status(400).json({ error: 'Allergen name, severity, and reaction are required.' });
    return;
  }
  const allowedSeverity = ['mild', 'moderate', 'severe', 'life_threatening'];
  if (!allowedSeverity.includes(severity)) {
    res.status(400).json({ error: 'Invalid allergy severity level.' });
    return;
  }
  const now = new Date().toISOString();
  const created = await db.allergies.create({
    id: crypto.randomUUID(),
    patientId: req.user!.id,
    allergenName: String(allergenName).trim(),
    severity,
    reaction: String(reaction).trim(),
    notes: notes ? String(notes).trim() : '',
    recordedDate: recordedDate ? String(recordedDate) : now.slice(0, 10),
    verificationStatus: 'patient_reported',
    createdAt: now,
    updatedAt: now,
  });

  const profile = await db.patientProfiles.findOne({ userId: req.user!.id });
  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'patient',
    action: 'ALLERGY_ADDED',
    resourceType: 'Allergy',
    resourceId: created.id,
    patientId: req.user!.id,
    patientMediId: profile?.mediId,
    details: `Patient logged allergy: ${created.allergenName} (${created.severity}) — marked patient-reported.`,
    ipAddress: req.ip,
  });

  res.status(201).json({ allergy: created });
});

router.delete('/allergies/:id', async (req: AuthenticatedRequest, res) => {
  const existing = await db.allergies.findById(req.params.id);
  if (!existing || existing.patientId !== req.user!.id) {
    res.status(404).json({ error: 'Allergy entry not found.' });
    return;
  }
  await db.allergies.deleteById(existing.id);
  res.json({ message: 'Allergy entry removed.' });
});

// Medications CRUD
router.get('/medications', async (req: AuthenticatedRequest, res) => {
  const medications = await db.medications.find({ patientId: req.user!.id });
  res.json({ medications });
});

router.post('/medications', async (req: AuthenticatedRequest, res) => {
  const { medicineName, dosage, frequency, startDate, endDate, prescribingDoctor, instructions } =
    req.body as Record<string, any>;
  if (!medicineName || !dosage || !frequency) {
    res.status(400).json({ error: 'Medicine name, dosage, and frequency are required.' });
    return;
  }
  const now = new Date().toISOString();
  const created = await db.medications.create({
    id: crypto.randomUUID(),
    patientId: req.user!.id,
    medicineName: String(medicineName).trim(),
    dosage: String(dosage).trim(),
    frequency: String(frequency).trim(),
    startDate: startDate ? String(startDate) : now.slice(0, 10),
    endDate: endDate ? String(endDate) : undefined,
    prescribingDoctor: prescribingDoctor ? String(prescribingDoctor).trim() : undefined,
    instructions: instructions ? String(instructions).trim() : undefined,
    active: true,
    source: 'patient_reported',
    createdAt: now,
    updatedAt: now,
  });
  res.status(201).json({ medication: created });
});

router.put('/medications/:id', async (req: AuthenticatedRequest, res) => {
  const existing = await db.medications.findById(req.params.id);
  if (!existing || existing.patientId !== req.user!.id) {
    res.status(404).json({ error: 'Medication not found.' });
    return;
  }
  const updated = await db.medications.updateById(existing.id, {
    active: typeof req.body.active === 'boolean' ? req.body.active : existing.active,
    instructions: req.body.instructions !== undefined ? String(req.body.instructions) : existing.instructions,
    endDate: req.body.endDate !== undefined ? String(req.body.endDate) : existing.endDate,
  });
  res.json({ medication: updated });
});

router.delete('/medications/:id', async (req: AuthenticatedRequest, res) => {
  const existing = await db.medications.findById(req.params.id);
  if (!existing || existing.patientId !== req.user!.id) {
    res.status(404).json({ error: 'Medication not found.' });
    return;
  }
  await db.medications.deleteById(existing.id);
  res.json({ message: 'Medication removed.' });
});

// Access history (patient-visible audit log)
router.get('/access-history', async (req: AuthenticatedRequest, res) => {
  const logs = (await db.auditLogs.find({ patientId: req.user!.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  res.json({ logs });
});

// Directory of verified doctors for booking appointments
router.get('/doctors', async (_req, res) => {
  const doctorProfiles = await db.doctorProfiles.find({ verificationStatus: 'verified' });
  const users = await db.users.find({ role: 'doctor', status: 'active' });
  const userMap = new Map(users.map((u) => [u.id, u]));

  const doctors = doctorProfiles
    .map((dp) => {
      const u = userMap.get(dp.userId);
      if (!u) return null;
      return {
        doctorId: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        qualification: dp.qualification,
        specialization: dp.specialization,
        registrationNumber: dp.registrationNumber,
        hospitalId: dp.hospitalId,
        hospitalAffiliation: dp.hospitalAffiliation,
        department: dp.department,
        consultationFee: dp.consultationFee,
        availableSlots: dp.availableSlots,
        bio: dp.bio,
      };
    })
    .filter(Boolean);

  res.json({ doctors });
});

export default router;
