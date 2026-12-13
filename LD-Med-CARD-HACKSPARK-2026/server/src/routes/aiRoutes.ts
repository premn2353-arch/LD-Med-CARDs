import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { db } from '../config/database.ts';
import { authenticate, authorizeRoles, type AuthenticatedRequest } from '../middleware/auth.ts';
import { aiRateLimiter } from '../middleware/security.ts';
import {
  createAuditLog,
  getActiveConsent,
  mapRecordCategoryToConsentCategory,
  resolveSafeUploadPath,
} from '../services/helpers.ts';
import { generateMedicalReportExplanation, isGeminiConfigured } from '../services/geminiClient.ts';

const router = Router();

const ALLOWED_AI_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'text/plain',
]);
const ALLOWED_AI_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.txt']);

const aiUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_AI_MIMES.has(file.mimetype) || !ALLOWED_AI_EXTS.has(ext)) {
      cb(new Error('Only PDF, PNG, JPG/JPEG, or TXT medical reports up to 5 MB are supported.'));
      return;
    }
    cb(null, true);
  },
});

router.get('/status', authenticate, (_req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: 'gemini-4-hydrogen',
    supportedLanguages: ['en', 'ta'],
    maxFileSizeMb: 5,
    disclaimer: 'AI-generated educational explanations only. Never diagnoses or prescribes medication.',
  });
});

router.post(
  '/explain-report',
  authenticate,
  authorizeRoles('patient', 'doctor', 'hospital'),
  aiRateLimiter,
  (req, res, next) => {
    const ct = req.headers['content-type'] || '';
    if (ct.includes('multipart/form-data')) {
      aiUpload.single('file')(req, res, (err: any) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Invalid report file upload.' });
          return;
        }
        next();
      });
    } else {
      next();
    }
  },
  async (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { recordId, reportText } = (req.body || {}) as {
      recordId?: string;
      reportText?: string;
    };

    let sourceLabel = 'Uploaded Report';
    let textPayload = reportText ? String(reportText).trim() : '';
    let fileBuffer: Buffer | undefined = req.file?.buffer;
    let fileMimeType: string | undefined = req.file?.mimetype;
    let auditedPatientId: string | undefined = user.role === 'patient' ? user.id : undefined;
    let auditedMediId: string | undefined;

    if (req.file) {
      sourceLabel = req.file.originalname;
    }

    if (recordId) {
      const record = await db.medicalRecords.findById(String(recordId).trim());
      if (!record) {
        res.status(404).json({ error: 'Selected medical record was not found.' });
        return;
      }

      // Enforce ownership or active patient consent
      if (user.role === 'patient') {
        if (record.patientId !== user.id) {
          res.status(403).json({ error: 'You can only explain medical records from your own profile.' });
          return;
        }
      } else {
        const reqCategory = mapRecordCategoryToConsentCategory(record.category);
        const consent = await getActiveConsent(user.id, record.patientId, reqCategory);
        if (!consent) {
          res.status(403).json({
            error: 'Active patient consent covering this record category is required before running AI explanation.',
          });
          return;
        }
      }

      auditedPatientId = record.patientId;
      auditedMediId = record.patientMediId;
      sourceLabel = `${record.title} (${record.recordDate})`;
      const structuredNotes = [
        `Title: ${record.title}`,
        `Category: ${record.category.replace(/_/g, ' ')}`,
        `Date: ${record.recordDate}`,
        record.doctorName ? `Doctor: ${record.doctorName}` : '',
        record.hospitalName ? `Hospital: ${record.hospitalName}` : '',
        `Clinical Details: ${record.description}`,
      ]
        .filter(Boolean)
        .join('\n');

      textPayload = textPayload ? `${structuredNotes}\n\nAdditional Notes:\n${textPayload}` : structuredNotes;

      if (!fileBuffer && record.attachment) {
        const safePath = resolveSafeUploadPath(record.attachment.storedName);
        if (safePath && fs.existsSync(safePath)) {
          fileBuffer = fs.readFileSync(safePath);
          fileMimeType = record.attachment.mimeType;
        }
      }
    }

    if (!fileBuffer && !textPayload) {
      res.status(400).json({
        error: 'Provide a medical report file (PDF/PNG/JPG/TXT), select an existing record, or paste report text.',
      });
      return;
    }

    if (textPayload && textPayload.length < 15 && !fileBuffer) {
      res.status(400).json({
        error: 'Please enter at least 15 characters of medical report text for a meaningful explanation.',
      });
      return;
    }

    try {
      const explanation = await generateMedicalReportExplanation({
        sourceLabel,
        reportText: textPayload || undefined,
        fileBuffer,
        fileMimeType,
      });

      if (auditedPatientId && !auditedMediId) {
        const patProfile = await db.patientProfiles.findOne({ userId: auditedPatientId });
        auditedMediId = patProfile?.mediId;
      }

      await createAuditLog({
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        action: 'AI_REPORT_EXPLAINED',
        resourceType: recordId ? 'MedicalRecord' : 'UploadedDocument',
        resourceId: recordId || undefined,
        patientId: auditedPatientId,
        patientMediId: auditedMediId,
        details: `Generated bilingual (EN/TA) educational AI explanation for "${sourceLabel}" via ${explanation.model}.`,
        ipAddress: req.ip,
      });

      res.json({ explanation });
    } catch (err: any) {
      const status = err?.status && Number(err.status) >= 400 ? Number(err.status) : 502;
      res.status(status).json({
        error: err?.message || 'AI medical report explanation failed. Please try again later.',
      });
    }
  }
);

export default router;
