import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import QRCode from 'qrcode';
import { db } from '../config/database.ts';
import { authenticate, authorizeRoles, type AuthenticatedRequest } from '../middleware/auth.ts';
import { emergencyRateLimiter } from '../middleware/security.ts';
import {
  createAuditLog,
  createNotification,
  expireElapsedConsents,
  getActiveConsent,
  mapRecordCategoryToConsentCategory,
  mapRecordToFhirResource,
  medicalUpload,
  parseBoundedHours,
  resolveSafeUploadPath,
  sanitizeConsentCategories,
} from '../services/helpers.ts';
import type { ConsentCategory, RecordCategory } from '../types/domain.ts';

const router = Router();

// ==========================================
// 1. CONSENT MANAGEMENT
// ==========================================

router.get('/consents', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  let consents =
    user.role === 'patient'
      ? await db.consents.find({ patientId: user.id })
      : user.role === 'admin'
        ? await db.consents.find()
        : await db.consents.find({ requesterId: user.id });

  // Automatically expire any elapsed approved consents
  await expireElapsedConsents(consents);

  consents.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ consents });
});

router.post('/consents', authenticate, authorizeRoles('doctor', 'hospital'), async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const { mediId, categories, purpose, durationHours } = req.body as {
    mediId?: string;
    categories?: ConsentCategory[];
    purpose?: string;
    durationHours?: number;
  };

  const validCategories = sanitizeConsentCategories(categories);
  if (!mediId || validCategories.length === 0 || !purpose || !String(purpose).trim()) {
    res.status(400).json({ error: 'Medi-ID, valid categories, and purpose are required.' });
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

  let detail = 'Healthcare Provider';
  if (user.role === 'doctor') {
    const dp = await db.doctorProfiles.findOne({ userId: user.id });
    if (dp) detail = `${dp.specialization} · ${dp.hospitalAffiliation}`;
  } else if (user.role === 'hospital') {
    const hp = await db.hospitalProfiles.findOne({ userId: user.id });
    if (hp) detail = `Hospital · ${hp.city}`;
  }

  const now = new Date().toISOString();
  const consent = await db.consents.create({
    id: crypto.randomUUID(),
    patientId: patientUser.id,
    patientName: patientUser.fullName,
    patientMediId: patientProfile.mediId,
    requesterId: user.id,
    requesterRole: user.role === 'hospital' ? 'hospital' : 'doctor',
    requesterName: user.fullName,
    requesterDetail: detail,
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
    title: 'New Consent Request',
    message: `${user.fullName} requested access to ${validCategories.join(', ').replace(/_/g, ' ')}.`,
    link: '/patient/consents',
  });

  await createAuditLog({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'CONSENT_REQUESTED',
    resourceType: 'Consent',
    resourceId: consent.id,
    patientId: patientUser.id,
    patientMediId: patientProfile.mediId,
    details: `Requested ${validCategories.join(', ')} (${consent.durationHours}h).`,
    ipAddress: req.ip,
  });

  res.status(201).json({ consent });
});

router.put('/consents/:id/approve', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const consent = await db.consents.findById(req.params.id);
  if (!consent || consent.patientId !== req.user!.id) {
    res.status(404).json({ error: 'Consent request not found.' });
    return;
  }
  if (consent.status !== 'pending') {
    res.status(400).json({ error: 'Only pending consent requests can be approved.' });
    return;
  }

  let approvedCategories: ConsentCategory[];
  if (req.body?.approvedCategories !== undefined) {
    approvedCategories = sanitizeConsentCategories(req.body.approvedCategories);
    if (approvedCategories.length === 0) {
      res.status(400).json({ error: 'At least one valid consent category must be selected to approve.' });
      return;
    }
  } else {
    approvedCategories = sanitizeConsentCategories(consent.requestedCategories);
  }

  const durationHours = parseBoundedHours(req.body?.durationHours, consent.durationHours || 72, 1, 720);
  if (durationHours === null) {
    res.status(400).json({ error: 'Approved consent duration must be between 1 and 720 hours.' });
    return;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationHours * 3600000).toISOString();

  const updated = await db.consents.updateById(consent.id, {
    status: 'approved',
    approvedCategories,
    durationHours,
    expiresAt,
    respondedAt: now.toISOString(),
  });

  await createNotification({
    userId: consent.requesterId,
    type: 'consent',
    title: 'Patient Consent Approved',
    message: `${req.user!.fullName} (${consent.patientMediId}) approved access to ${approvedCategories.join(', ').replace(/_/g, ' ')} for ${durationHours} hours.`,
    link: consent.requesterRole === 'doctor' ? '/doctor/records' : '/hospital/access-requests',
  });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'patient',
    action: 'CONSENT_APPROVED',
    resourceType: 'Consent',
    resourceId: consent.id,
    patientId: req.user!.id,
    patientMediId: consent.patientMediId,
    details: `Approved ${consent.requesterName} for [${approvedCategories.join(', ')}] until ${expiresAt}.`,
    ipAddress: req.ip,
  });

  res.json({ consent: updated });
});

router.put('/consents/:id/reject', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const consent = await db.consents.findById(req.params.id);
  if (!consent || consent.patientId !== req.user!.id) {
    res.status(404).json({ error: 'Consent request not found.' });
    return;
  }
  if (consent.status !== 'pending') {
    res.status(400).json({ error: 'Only pending consent requests can be rejected.' });
    return;
  }
  const updated = await db.consents.updateById(consent.id, {
    status: 'rejected',
    respondedAt: new Date().toISOString(),
  });

  await createNotification({
    userId: consent.requesterId,
    type: 'consent',
    title: 'Patient Consent Rejected',
    message: `${req.user!.fullName} (${consent.patientMediId}) declined your record access request.`,
  });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'patient',
    action: 'CONSENT_REJECTED',
    resourceType: 'Consent',
    resourceId: consent.id,
    patientId: req.user!.id,
    patientMediId: consent.patientMediId,
    details: `Rejected access request from ${consent.requesterName}.`,
    ipAddress: req.ip,
  });

  res.json({ consent: updated });
});

router.put('/consents/:id/revoke', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const consent = await db.consents.findById(req.params.id);
  if (!consent || consent.patientId !== req.user!.id) {
    res.status(404).json({ error: 'Consent record not found.' });
    return;
  }
  if (consent.status === 'approved' && consent.expiresAt && new Date(consent.expiresAt).getTime() <= Date.now()) {
    await db.consents.updateById(consent.id, { status: 'expired' });
    res.status(400).json({ error: 'This consent permission has already expired.' });
    return;
  }
  if (consent.status !== 'approved') {
    res.status(400).json({ error: 'Only active approved consents can be revoked.' });
    return;
  }
  const updated = await db.consents.updateById(consent.id, {
    status: 'revoked',
    revokedAt: new Date().toISOString(),
  });

  await createNotification({
    userId: consent.requesterId,
    type: 'consent',
    title: 'Record Access Revoked',
    message: `${req.user!.fullName} (${consent.patientMediId}) revoked your access to their medical records.`,
  });

  await createAuditLog({
    actorId: req.user!.id,
    actorName: req.user!.fullName,
    actorRole: 'patient',
    action: 'CONSENT_REVOKED',
    resourceType: 'Consent',
    resourceId: consent.id,
    patientId: req.user!.id,
    patientMediId: consent.patientMediId,
    details: `Revoked previously granted consent for ${consent.requesterName}.`,
    ipAddress: req.ip,
  });

  res.json({ consent: updated });
});

// ==========================================
// 2. MEDICAL RECORDS & PRIVATE DOCUMENTS
// ==========================================

const VALID_RECORD_CATEGORIES: RecordCategory[] = [
  'illness', 'surgery', 'admission', 'consultation', 'prescription',
  'lab_report', 'diagnostic_report', 'allergy', 'medication', 'vaccination', 'family_history',
];

router.post(
  '/records',
  authenticate,
  authorizeRoles('patient', 'doctor', 'hospital'),
  (req, res, next) => {
    medicalUpload.single('file')(req, res, (err: any) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Invalid medical file upload.' });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { patientId: requestedPatientId, title, category, description, recordDate, hospitalName } =
      req.body as Record<string, any>;

    if (!title || !category || !description) {
      res.status(400).json({ error: 'Record title, category, and description are required.' });
      return;
    }
    if (!VALID_RECORD_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Invalid medical record category.' });
      return;
    }

    let targetPatientId = user.id;
    let isClinicallyVerified = false;
    let doctorName: string | undefined;
    let resolvedHospitalName = hospitalName ? String(hospitalName).trim() : undefined;

    if (user.role === 'doctor' || user.role === 'hospital') {
      if (!requestedPatientId) {
        res.status(400).json({ error: 'Target patientId is required when authoring clinical records.' });
        return;
      }
      const requiredCategory = mapRecordCategoryToConsentCategory(category);
      const consent = await getActiveConsent(user.id, String(requestedPatientId), requiredCategory);
      if (!consent) {
        res.status(403).json({
          error: `Active patient consent covering "${requiredCategory.replace(/_/g, ' ')}" is required before adding this record.`,
        });
        return;
      }
      targetPatientId = String(requestedPatientId);
      isClinicallyVerified = user.verificationStatus === 'verified';
      if (user.role === 'doctor') {
        const dp = await db.doctorProfiles.findOne({ userId: user.id });
        doctorName = user.fullName;
        resolvedHospitalName = resolvedHospitalName || dp?.hospitalAffiliation;
      } else {
        resolvedHospitalName = resolvedHospitalName || user.fullName;
      }
    }

    const patientProfile = await db.patientProfiles.findOne({ userId: targetPatientId });
    if (!patientProfile) {
      res.status(404).json({ error: 'Target patient profile not found.' });
      return;
    }

    const now = new Date().toISOString();
    const record = await db.medicalRecords.create({
      id: crypto.randomUUID(),
      patientId: targetPatientId,
      patientMediId: patientProfile.mediId,
      title: String(title).trim(),
      category,
      description: String(description).trim(),
      recordDate: recordDate ? String(recordDate) : now.slice(0, 10),
      authoredByUserId: user.id,
      authoredByRole: user.role,
      doctorName,
      hospitalName: resolvedHospitalName,
      isClinicallyVerified,
      fhirResourceType: mapRecordToFhirResource(category),
      attachment: req.file
        ? {
            storedName: req.file.filename,
            originalName: req.file.originalname,
            mimeType: req.file.mimetype,
            sizeBytes: req.file.size,
          }
        : undefined,
      createdAt: now,
      updatedAt: now,
    });

    if (user.id !== targetPatientId) {
      await createNotification({
        userId: targetPatientId,
        type: 'report',
        title: 'New Medical Record Added',
        message: `${user.fullName} added "${record.title}" (${record.category.replace(/_/g, ' ')}) to your health timeline.`,
        link: '/patient/history',
      });
    }

    await createAuditLog({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'MEDICAL_RECORD_CREATED',
      resourceType: 'MedicalRecord',
      resourceId: record.id,
      patientId: targetPatientId,
      patientMediId: patientProfile.mediId,
      details: `Created ${record.category} record "${record.title}" (clinicallyVerified: ${isClinicallyVerified}).`,
      ipAddress: req.ip,
    });

    res.status(201).json({ record });
  }
);

router.get('/records/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const record = await db.medicalRecords.findById(req.params.id);
  if (!record) {
    res.status(404).json({ error: 'Medical record not found.' });
    return;
  }

  if (user.role === 'patient') {
    if (record.patientId !== user.id) {
      res.status(403).json({ error: 'You are not authorized to view this medical record.' });
      return;
    }
  } else if (user.role === 'doctor' || user.role === 'hospital') {
    const reqCat = mapRecordCategoryToConsentCategory(record.category);
    const consent = await getActiveConsent(user.id, record.patientId, reqCat);
    if (!consent) {
      res.status(403).json({ error: 'Active patient consent covering this category is required.' });
      return;
    }
  }

  res.json({ record });
});

router.get('/records/:id/file', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const record = await db.medicalRecords.findById(req.params.id);
  if (!record || !record.attachment) {
    res.status(404).json({ error: 'Attached medical document not found.' });
    return;
  }

  if (user.role === 'patient') {
    if (record.patientId !== user.id) {
      res.status(403).json({ error: 'Access denied to another patient document.' });
      return;
    }
  } else if (user.role === 'doctor' || user.role === 'hospital') {
    const reqCat = mapRecordCategoryToConsentCategory(record.category);
    const consent = await getActiveConsent(user.id, record.patientId, reqCat);
    if (!consent) {
      res.status(403).json({ error: 'Active patient consent is required to download this document.' });
      return;
    }
  }

  const safePath = resolveSafeUploadPath(record.attachment.storedName);
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Stored document file is unavailable.' });
    return;
  }

  await createAuditLog({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'MEDICAL_DOCUMENT_DOWNLOADED',
    resourceType: 'MedicalRecord',
    resourceId: record.id,
    patientId: record.patientId,
    patientMediId: record.patientMediId,
    details: `Authorized download of ${record.attachment.originalName}.`,
    ipAddress: req.ip,
  });

  res.setHeader('Content-Type', record.attachment.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${record.attachment.originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
  fs.createReadStream(safePath).pipe(res);
});

router.put('/records/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const record = await db.medicalRecords.findById(req.params.id);
  if (!record) {
    res.status(404).json({ error: 'Medical record not found.' });
    return;
  }
  if (record.authoredByUserId !== user.id && user.role !== 'admin') {
    res.status(403).json({ error: 'Only the record author may update this entry.' });
    return;
  }
  const updated = await db.medicalRecords.updateById(record.id, {
    title: req.body.title ? String(req.body.title).trim() : record.title,
    description: req.body.description ? String(req.body.description).trim() : record.description,
    recordDate: req.body.recordDate ? String(req.body.recordDate) : record.recordDate,
  });
  res.json({ record: updated });
});

router.delete('/records/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const record = await db.medicalRecords.findById(req.params.id);
  if (!record) {
    res.status(404).json({ error: 'Medical record not found.' });
    return;
  }
  if (record.patientId !== user.id && record.authoredByUserId !== user.id && user.role !== 'admin') {
    res.status(403).json({ error: 'You are not permitted to delete this record.' });
    return;
  }
  if (record.attachment) {
    const safePath = resolveSafeUploadPath(record.attachment.storedName);
    if (safePath && fs.existsSync(safePath)) {
      fs.unlinkSync(safePath);
    }
  }
  await db.medicalRecords.deleteById(record.id);
  res.json({ message: 'Medical record deleted.' });
});

// ==========================================
// 3. DIGITAL PRESCRIPTIONS
// ==========================================

router.post('/prescriptions', authenticate, authorizeRoles('doctor'), async (req: AuthenticatedRequest, res) => {
  const doctor = req.user!;
  const doctorProfile = await db.doctorProfiles.findOne({ userId: doctor.id });
  const { patientId, diagnosis, clinicalNotes, medications, prescriptionDate } = req.body as Record<string, any>;

  if (!patientId || !diagnosis || !Array.isArray(medications) || medications.length === 0) {
    res.status(400).json({ error: 'Patient, diagnosis, and at least one medication item are required.' });
    return;
  }

  const consent = await getActiveConsent(doctor.id, String(patientId), 'prescriptions');
  if (!consent) {
    res.status(403).json({
      error: 'Active patient consent including Prescriptions is required to issue a digital prescription.',
    });
    return;
  }

  const patientProfile = await db.patientProfiles.findOne({ userId: String(patientId) });
  if (!patientProfile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }

  const cleanMeds = medications.map((m: any) => ({
    medicineName: String(m.medicineName || '').trim(),
    dosage: String(m.dosage || '').trim(),
    frequency: String(m.frequency || '').trim(),
    duration: String(m.duration || '').trim(),
    instructions: m.instructions ? String(m.instructions).trim() : '',
  }));

  if (cleanMeds.some((m) => !m.medicineName || !m.dosage || !m.frequency || !m.duration)) {
    res.status(400).json({ error: 'Each medication requires name, dosage, frequency, and duration.' });
    return;
  }

  const now = new Date().toISOString();
  const rxDate = prescriptionDate ? String(prescriptionDate) : now.slice(0, 10);

  const prescription = await db.prescriptions.create({
    id: crypto.randomUUID(),
    patientId: String(patientId),
    patientMediId: patientProfile.mediId,
    doctorId: doctor.id,
    doctorName: doctor.fullName,
    doctorQualification: doctorProfile?.qualification,
    doctorRegistrationNumber: doctorProfile?.registrationNumber,
    hospitalName: doctorProfile?.hospitalAffiliation,
    diagnosis: String(diagnosis).trim(),
    clinicalNotes: clinicalNotes ? String(clinicalNotes).trim() : '',
    medications: cleanMeds,
    prescriptionDate: rxDate,
    fhirResourceType: 'MedicationRequest',
    createdAt: now,
    updatedAt: now,
  });

  // Sync prescribed medications to patient's active medication list
  for (const m of cleanMeds) {
    await db.medications.create({
      id: crypto.randomUUID(),
      patientId: String(patientId),
      medicineName: m.medicineName,
      dosage: m.dosage,
      frequency: m.frequency,
      startDate: rxDate,
      prescribingDoctor: doctor.fullName,
      instructions: m.instructions,
      active: true,
      source: 'prescription',
      createdAt: now,
      updatedAt: now,
    });
  }

  await createNotification({
    userId: String(patientId),
    type: 'prescription',
    title: 'New Digital Prescription',
    message: `${doctor.fullName} issued a digital prescription for "${prescription.diagnosis}" (${cleanMeds.length} medication${cleanMeds.length > 1 ? 's' : ''}).`,
    link: '/patient/prescriptions',
  });

  await createAuditLog({
    actorId: doctor.id,
    actorName: doctor.fullName,
    actorRole: 'doctor',
    action: 'PRESCRIPTION_CREATED',
    resourceType: 'Prescription',
    resourceId: prescription.id,
    patientId: String(patientId),
    patientMediId: patientProfile.mediId,
    details: `Authored digital prescription (${cleanMeds.map((m) => m.medicineName).join(', ')}).`,
    ipAddress: req.ip,
  });

  res.status(201).json({ prescription });
});

router.get('/prescriptions', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  let prescriptions =
    user.role === 'patient'
      ? await db.prescriptions.find({ patientId: user.id })
      : user.role === 'doctor'
        ? await db.prescriptions.find({ doctorId: user.id })
        : user.role === 'admin'
          ? await db.prescriptions.find()
          : [];

  prescriptions.sort((a, b) => b.prescriptionDate.localeCompare(a.prescriptionDate));
  res.json({ prescriptions });
});

router.get('/prescriptions/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const rx = await db.prescriptions.findById(req.params.id);
  if (!rx) {
    res.status(404).json({ error: 'Prescription not found.' });
    return;
  }
  if (user.role === 'patient' && rx.patientId !== user.id) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  if (user.role === 'doctor' && rx.doctorId !== user.id) {
    const consent = await getActiveConsent(user.id, rx.patientId, 'prescriptions');
    if (!consent) {
      res.status(403).json({ error: 'Active patient consent is required.' });
      return;
    }
  }
  if (user.role === 'hospital') {
    const consent = await getActiveConsent(user.id, rx.patientId, 'prescriptions');
    if (!consent) {
      res.status(403).json({ error: 'Active patient consent covering prescriptions is required for hospital access.' });
      return;
    }
  }
  res.json({ prescription: rx });
});

// ==========================================
// 4. APPOINTMENTS (WITH DOUBLE-BOOKING CHECK)
// ==========================================

router.get('/appointments', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  let appointments =
    user.role === 'patient'
      ? await db.appointments.find({ patientId: user.id })
      : user.role === 'doctor'
        ? await db.appointments.find({ doctorId: user.id })
        : user.role === 'hospital'
          ? await db.appointments.find({ hospitalId: user.id })
          : await db.appointments.find();

  appointments.sort((a, b) => a.date.localeCompare(b.date));
  res.json({ appointments });
});

router.post('/appointments', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const patient = req.user!;
  const { doctorId, date, timeSlot, reason } = req.body as Record<string, any>;
  if (!doctorId || !date || !timeSlot || !reason) {
    res.status(400).json({ error: 'Doctor, date, time slot, and reason for visit are required.' });
    return;
  }

  const doctorUser = await db.users.findById(String(doctorId));
  const doctorProfile = await db.doctorProfiles.findOne({ userId: String(doctorId) });
  if (!doctorUser || !doctorProfile || doctorProfile.verificationStatus !== 'verified') {
    res.status(404).json({ error: 'Selected verified doctor was not found.' });
    return;
  }

  // Prevent duplicate booking of the same doctor + date + timeSlot
  const existingSlots = await db.appointments.find({
    doctorId: doctorUser.id,
    date: String(date),
    timeSlot: String(timeSlot),
  });
  const conflict = existingSlots.find((a) => a.status !== 'cancelled' && a.status !== 'rejected');
  if (conflict) {
    res.status(409).json({
      error: `Time slot ${timeSlot} on ${date} is already booked for ${doctorUser.fullName}. Please select another slot.`,
    });
    return;
  }

  const patientProfile = await db.patientProfiles.findOne({ userId: patient.id });
  const now = new Date().toISOString();
  const appointment = await db.appointments.create({
    id: crypto.randomUUID(),
    patientId: patient.id,
    patientName: patient.fullName,
    patientMediId: patientProfile?.mediId || '',
    doctorId: doctorUser.id,
    doctorName: doctorUser.fullName,
    specialization: doctorProfile.specialization,
    hospitalId: doctorProfile.hospitalId,
    hospitalName: doctorProfile.hospitalAffiliation,
    date: String(date),
    timeSlot: String(timeSlot),
    reason: String(reason).trim(),
    status: 'scheduled',
    createdAt: now,
    updatedAt: now,
  });

  await createNotification({
    userId: doctorUser.id,
    type: 'appointment',
    title: 'New Appointment Request',
    message: `${patient.fullName} (${appointment.patientMediId}) booked ${date} at ${timeSlot}.`,
    link: '/doctor/appointments',
  });

  await createNotification({
    userId: patient.id,
    type: 'appointment',
    title: 'Appointment Booked',
    message: `Your visit with ${doctorUser.fullName} is scheduled for ${date} at ${timeSlot}.`,
    link: '/patient/appointments',
  });

  await createAuditLog({
    actorId: patient.id,
    actorName: patient.fullName,
    actorRole: 'patient',
    action: 'APPOINTMENT_BOOKED',
    resourceType: 'Appointment',
    resourceId: appointment.id,
    patientId: patient.id,
    patientMediId: appointment.patientMediId,
    details: `Booked appointment with ${doctorUser.fullName} on ${date} at ${timeSlot}.`,
    ipAddress: req.ip,
  });

  res.status(201).json({ appointment });
});

router.put('/appointments/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const apt = await db.appointments.findById(req.params.id);
  if (!apt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const isParticipant =
    apt.patientId === user.id ||
    apt.doctorId === user.id ||
    (user.role === 'hospital' && apt.hospitalId === user.id) ||
    user.role === 'admin';

  if (!isParticipant) {
    res.status(403).json({ error: 'You are not authorized to modify this appointment.' });
    return;
  }

  const { status, date, timeSlot, notes } = req.body as Record<string, any>;

  // Check slot conflict on reschedule
  if ((date && date !== apt.date) || (timeSlot && timeSlot !== apt.timeSlot)) {
    const newDate = date ? String(date) : apt.date;
    const newSlot = timeSlot ? String(timeSlot) : apt.timeSlot;
    const conflicts = await db.appointments.find({
      doctorId: apt.doctorId,
      date: newDate,
      timeSlot: newSlot,
    });
    if (conflicts.some((c) => c.id !== apt.id && c.status !== 'cancelled' && c.status !== 'rejected')) {
      res.status(409).json({ error: `Slot ${newSlot} on ${newDate} is unavailable.` });
      return;
    }
  }

  const updated = await db.appointments.updateById(apt.id, {
    status: status || apt.status,
    date: date ? String(date) : apt.date,
    timeSlot: timeSlot ? String(timeSlot) : apt.timeSlot,
    notes: notes !== undefined ? String(notes).trim() : apt.notes,
  });

  const notifyUserId = user.id === apt.patientId ? apt.doctorId : apt.patientId;
  await createNotification({
    userId: notifyUserId,
    type: 'appointment',
    title: 'Appointment Updated',
    message: `Appointment on ${updated?.date} (${updated?.timeSlot}) is now ${updated?.status}.`,
    link: notifyUserId === apt.patientId ? '/patient/appointments' : '/doctor/appointments',
  });

  res.json({ appointment: updated });
});

// ==========================================
// 5. EMERGENCY QR SYSTEM (REVOCABLE & EXPIRING)
// ==========================================

router.get('/emergency/tokens', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const tokens = (await db.emergencyTokens.find({ patientId: req.user!.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const now = Date.now();
  const origin = `${req.protocol}://${req.get('host')}`;

  const enriched = [];
  for (const t of tokens) {
    if (t.status === 'active' && new Date(t.expiresAt).getTime() <= now) {
      await db.emergencyTokens.updateById(t.id, { status: 'expired' });
      t.status = 'expired';
    }
    const url = `${origin}/emergency/${t.token}`;
    const qrDataUrl =
      t.status === 'active'
        ? await QRCode.toDataURL(url, { width: 280, margin: 1, color: { dark: '#0F172A', light: '#FFFFFF' } })
        : null;
    enriched.push({ ...t, emergencyUrl: `/emergency/${t.token}`, fullUrl: url, qrDataUrl });
  }

  res.json({ tokens: enriched });
});

router.post('/emergency/generate', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await db.patientProfiles.findOne({ userId: user.id });
  if (!profile) {
    res.status(404).json({ error: 'Patient profile not found.' });
    return;
  }

  const { expiresInHours, sharedFields } = (req.body || {}) as {
    expiresInHours?: unknown;
    sharedFields?: Partial<Record<
      'showName' | 'showMediId' | 'showBloodGroup' | 'showEmergencyContact' | 'showAllergies' | 'showCriticalInfo' | 'showInstructions',
      unknown
    >>;
  };

  const boundedHours = parseBoundedHours(expiresInHours, 720, 1, 2160);
  if (boundedHours === null) {
    res.status(400).json({ error: 'Emergency QR expiration window must be between 1 and 2160 hours.' });
    return;
  }

  const boolFlag = (val: unknown, fallback = true): boolean =>
    typeof val === 'boolean' ? val : fallback;

  // Revoke any previously active token so only one active emergency QR exists at a time
  const existing = await db.emergencyTokens.find({ patientId: user.id, status: 'active' });
  for (const old of existing) {
    await db.emergencyTokens.updateById(old.id, { status: 'revoked' });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + boundedHours * 3600000).toISOString();
  const randomToken = `emg_${crypto.randomBytes(24).toString('hex')}`;

  const tokenRecord = await db.emergencyTokens.create({
    id: crypto.randomUUID(),
    patientId: user.id,
    patientMediId: profile.mediId,
    token: randomToken,
    status: 'active',
    expiresAt,
    sharedFields: {
      showName: boolFlag(sharedFields?.showName, true),
      showMediId: boolFlag(sharedFields?.showMediId, true),
      showBloodGroup: boolFlag(sharedFields?.showBloodGroup, true),
      showEmergencyContact: boolFlag(sharedFields?.showEmergencyContact, true),
      showAllergies: boolFlag(sharedFields?.showAllergies, true),
      showCriticalInfo: boolFlag(sharedFields?.showCriticalInfo, true),
      showInstructions: boolFlag(sharedFields?.showInstructions, true),
    },
    accessCount: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });

  const origin = `${req.protocol}://${req.get('host')}`;
  const fullUrl = `${origin}/emergency/${randomToken}`;
  const qrDataUrl = await QRCode.toDataURL(fullUrl, {
    width: 280,
    margin: 1,
    color: { dark: '#0F172A', light: '#FFFFFF' },
  });

  await createAuditLog({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: 'patient',
    action: 'EMERGENCY_QR_GENERATED',
    resourceType: 'EmergencyToken',
    resourceId: tokenRecord.id,
    patientId: user.id,
    patientMediId: profile.mediId,
    details: `Generated revocable emergency QR token valid for ${boundedHours}h (expires ${expiresAt}).`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    token: {
      ...tokenRecord,
      emergencyUrl: `/emergency/${randomToken}`,
      fullUrl,
      qrDataUrl,
    },
  });
});

router.post('/emergency/revoke', authenticate, authorizeRoles('patient'), async (req: AuthenticatedRequest, res) => {
  const { tokenId } = (req.body || {}) as { tokenId?: string };
  if (tokenId) {
    const single = await db.emergencyTokens.findById(String(tokenId));
    if (!single || single.patientId !== req.user!.id) {
      res.status(404).json({ error: 'Emergency QR token not found.' });
      return;
    }
  }
  const tokens = tokenId
    ? [await db.emergencyTokens.findById(String(tokenId))].filter(Boolean)
    : await db.emergencyTokens.find({ patientId: req.user!.id, status: 'active' });

  let revokedCount = 0;
  for (const t of tokens) {
    if (t && t.patientId === req.user!.id && t.status === 'active') {
      await db.emergencyTokens.updateById(t.id, { status: 'revoked' });
      revokedCount += 1;
      await createAuditLog({
        actorId: req.user!.id,
        actorName: req.user!.fullName,
        actorRole: 'patient',
        action: 'EMERGENCY_QR_REVOKED',
        resourceType: 'EmergencyToken',
        resourceId: t.id,
        patientId: req.user!.id,
        patientMediId: t.patientMediId,
        details: 'Patient revoked emergency QR token.',
        ipAddress: req.ip,
      });
    }
  }

  res.json({ message: `Revoked ${revokedCount} active emergency QR token(s).`, revokedCount });
});

// Public emergency token resolver — NEVER exposes complete history, ONLY patient-selected emergency fields!
router.get('/emergency/:token', emergencyRateLimiter, async (req, res) => {
  const rawToken = String(req.params.token || '').trim();
  if (!rawToken || rawToken.length < 16) {
    res.status(400).json({ error: 'Invalid emergency token format.' });
    return;
  }

  const record = await db.emergencyTokens.findOne({ token: rawToken });
  if (!record) {
    res.status(404).json({ error: 'Emergency QR token not found or invalid.' });
    return;
  }

  if (record.status === 'revoked') {
    res.status(410).json({ error: 'This Emergency QR code has been revoked by the patient.' });
    return;
  }

  if (record.status === 'expired' || new Date(record.expiresAt).getTime() <= Date.now()) {
    if (record.status !== 'expired') {
      await db.emergencyTokens.updateById(record.id, { status: 'expired' });
    }
    res.status(410).json({ error: 'This Emergency QR code has expired.' });
    return;
  }

  const patientUser = await db.users.findById(record.patientId);
  const patientProfile = await db.patientProfiles.findOne({ userId: record.patientId });
  if (!patientUser || !patientProfile) {
    res.status(404).json({ error: 'Associated patient record unavailable.' });
    return;
  }

  const sf = record.sharedFields;
  const allergies = sf.showAllergies ? await db.allergies.find({ patientId: record.patientId }) : [];

  const nowIso = new Date().toISOString();
  await db.emergencyTokens.updateById(record.id, {
    accessCount: record.accessCount + 1,
    lastAccessedAt: nowIso,
  });

  await createAuditLog({
    actorName: 'Emergency QR Responder',
    actorRole: 'anonymous_emergency',
    action: 'EMERGENCY_QR_ACCESSED',
    resourceType: 'EmergencyToken',
    resourceId: record.id,
    patientId: record.patientId,
    patientMediId: record.patientMediId,
    details: 'Emergency QR token scanned; disclosed only patient-approved emergency fields.',
    ipAddress: req.ip,
  });

  await createNotification({
    userId: record.patientId,
    type: 'emergency_qr',
    title: 'Emergency QR Profile Accessed',
    message: `Your Emergency QR card was scanned on ${new Date().toLocaleString()}. Only your chosen emergency fields were shown.`,
    link: '/patient/access-history',
  });

  res.json({
    emergencyProfile: {
      accessedAt: nowIso,
      expiresAt: record.expiresAt,
      patientName: sf.showName ? patientUser.fullName : 'Hidden by Patient',
      mediId: sf.showMediId ? patientProfile.mediId : 'Hidden by Patient',
      bloodGroup: sf.showBloodGroup ? patientProfile.bloodGroup || 'Not Specified' : null,
      emergencyContact: sf.showEmergencyContact
        ? {
            name: patientProfile.emergencyContactName,
            phone: patientProfile.emergencyContactPhone,
            relation: patientProfile.emergencyContactRelation,
          }
        : null,
      allergies: sf.showAllergies
        ? allergies.map((a) => ({
            allergenName: a.allergenName,
            severity: a.severity,
            reaction: a.reaction,
            verificationStatus: a.verificationStatus,
          }))
        : null,
      criticalMedicalInfo: sf.showCriticalInfo ? patientProfile.criticalMedicalInfo || 'None specified' : null,
      emergencyInstructions: sf.showInstructions ? patientProfile.emergencyInstructions || 'None specified' : null,
      privacyNotice:
        'Full medical history, prescriptions, and private reports are locked and require explicit patient consent.',
    },
  });
});

// ==========================================
// 6. NOTIFICATIONS
// ==========================================

router.get('/notifications', authenticate, async (req: AuthenticatedRequest, res) => {
  const notifications = (await db.notifications.find({ userId: req.user!.id })).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  res.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.read).length,
  });
});

router.put('/notifications/read-all', authenticate, async (req: AuthenticatedRequest, res) => {
  const notifications = await db.notifications.find({ userId: req.user!.id, read: false });
  for (const n of notifications) {
    await db.notifications.updateById(n.id, { read: true });
  }
  res.json({ message: 'All notifications marked as read.' });
});

router.put('/notifications/:id/read', authenticate, async (req: AuthenticatedRequest, res) => {
  const notif = await db.notifications.findById(req.params.id);
  if (!notif || notif.userId !== req.user!.id) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  const updated = await db.notifications.updateById(notif.id, { read: true });
  res.json({ notification: updated });
});

export default router;
