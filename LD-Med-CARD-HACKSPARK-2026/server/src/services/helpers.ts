import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { db } from '../config/database.ts';
import type {
  AuditLog,
  Consent,
  ConsentCategory,
  Notification,
  RecordCategory,
  UserRole,
} from '../types/domain.ts';

export const UPLOAD_BASE_DIR = path.resolve(process.cwd(), 'server', 'uploads');

if (!fs.existsSync(UPLOAD_BASE_DIR)) {
  fs.mkdirSync(UPLOAD_BASE_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(UPLOAD_BASE_DIR)) {
      fs.mkdirSync(UPLOAD_BASE_DIR, { recursive: true });
    }
    cb(null, UPLOAD_BASE_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

export const medicalUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Only PDF, PNG, and JPG/JPEG medical documents up to 5 MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export function resolveSafeUploadPath(storedName: string): string | null {
  if (!storedName || storedName.includes('/') || storedName.includes('\\') || storedName.includes('..')) {
    return null;
  }
  const resolved = path.resolve(UPLOAD_BASE_DIR, storedName);
  if (!resolved.startsWith(UPLOAD_BASE_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export async function generateUniqueMediId(): Promise<string> {
  const year = new Date().getFullYear();
  const profiles = await db.patientProfiles.find();
  let maxSeq = 100;
  const prefix = `MP-${year}-`;
  for (const p of profiles) {
    if (p.mediId.startsWith(prefix)) {
      const seq = Number.parseInt(p.mediId.slice(prefix.length), 10);
      if (!Number.isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  let candidate = `${prefix}${String(maxSeq + 1).padStart(6, '0')}`;
  while (await db.patientProfiles.findOne({ mediId: candidate })) {
    maxSeq += 1;
    candidate = `${prefix}${String(maxSeq + 1).padStart(6, '0')}`;
  }
  return candidate;
}

export async function createAuditLog(input: {
  actorId?: string;
  actorName: string;
  actorRole: UserRole | 'anonymous_emergency';
  action: string;
  resourceType: string;
  resourceId?: string;
  patientId?: string;
  patientMediId?: string;
  details: string;
  ipAddress?: string;
}): Promise<AuditLog> {
  const log: AuditLog = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: new Date().toISOString(),
  };
  return db.auditLogs.create(log);
}

export async function createNotification(input: {
  userId: string;
  type: Notification['type'];
  title: string;
  message: string;
  link?: string;
}): Promise<Notification> {
  const notif: Notification = {
    id: crypto.randomUUID(),
    userId: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    read: false,
    link: input.link,
    createdAt: new Date().toISOString(),
  };
  return db.notifications.create(notif);
}

export const VALID_CONSENT_CATEGORIES: ReadonlySet<ConsentCategory> = new Set<ConsentCategory>([
  'medical_history',
  'prescriptions',
  'reports',
  'allergies',
  'medications',
]);

export function sanitizeConsentCategories(input: unknown): ConsentCategory[] {
  if (!Array.isArray(input)) return [];
  const unique = new Set<ConsentCategory>();
  for (const item of input) {
    if (typeof item === 'string' && VALID_CONSENT_CATEGORIES.has(item as ConsentCategory)) {
      unique.add(item as ConsentCategory);
    }
  }
  return Array.from(unique);
}

export function parseBoundedHours(
  raw: unknown,
  defaultHours: number,
  minHours: number,
  maxHours: number
): number | null {
  if (raw === undefined || raw === null || raw === '') return defaultHours;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < minHours || parsed > maxHours) {
    return null;
  }
  return Math.round(parsed);
}

export async function expireElapsedConsents(consents: Consent[]): Promise<Consent[]> {
  const now = Date.now();
  for (const c of consents) {
    if (c.status === 'approved' && c.expiresAt && new Date(c.expiresAt).getTime() <= now) {
      await db.consents.updateById(c.id, { status: 'expired' });
      c.status = 'expired';
    }
  }
  return consents;
}

export function mapRecordCategoryToConsentCategory(category: RecordCategory): ConsentCategory {
  if (category === 'prescription') return 'prescriptions';
  if (category === 'lab_report' || category === 'diagnostic_report') return 'reports';
  if (category === 'allergy') return 'allergies';
  if (category === 'medication') return 'medications';
  return 'medical_history';
}

export async function getActiveConsent(
  requesterId: string,
  patientId: string,
  requiredCategory?: ConsentCategory
): Promise<Consent | null> {
  const consents = await db.consents.find({ requesterId, patientId, status: 'approved' });
  const now = Date.now();
  for (const consent of consents) {
    if (consent.expiresAt && new Date(consent.expiresAt).getTime() <= now) {
      await db.consents.updateById(consent.id, { status: 'expired' });
      await createNotification({
        userId: patientId,
        type: 'consent',
        title: 'Access Permission Expired',
        message: `Time-limited access granted to ${consent.requesterName} has automatically expired.`,
        link: '/patient/consents',
      });
      continue;
    }
    if (!requiredCategory || consent.approvedCategories.includes(requiredCategory)) {
      return consent;
    }
  }
  return null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function mapRecordToFhirResource(category: RecordCategory): string {
  switch (category) {
    case 'illness':
    case 'family_history':
      return 'Condition';
    case 'surgery':
      return 'Procedure';
    case 'admission':
    case 'consultation':
      return 'Encounter';
    case 'prescription':
    case 'medication':
      return 'MedicationRequest';
    case 'lab_report':
    case 'diagnostic_report':
      return 'DiagnosticReport';
    case 'allergy':
      return 'AllergyIntolerance';
    case 'vaccination':
      return 'Immunization';
    default:
      return 'DocumentReference';
  }
}
