export type UserRole = 'patient' | 'doctor' | 'hospital' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'pending';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type RecordCategory =
  | 'illness'
  | 'surgery'
  | 'admission'
  | 'consultation'
  | 'prescription'
  | 'lab_report'
  | 'diagnostic_report'
  | 'allergy'
  | 'medication'
  | 'vaccination'
  | 'family_history';

export type ConsentCategory =
  | 'medical_history'
  | 'prescriptions'
  | 'reports'
  | 'allergies'
  | 'medications';

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  status: AccountStatus;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PatientProfile {
  id: string;
  userId: string;
  mediId: string;
  dateOfBirth: string;
  gender?: string;
  bloodGroup?: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation?: string;
  criticalMedicalInfo?: string;
  emergencyInstructions?: string;
  cardIssuedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  qualification: string;
  specialization: string;
  registrationNumber: string;
  hospitalId?: string;
  hospitalAffiliation: string;
  department?: string;
  consultationFee?: number;
  availableSlots: string[];
  bio?: string;
  verificationStatus: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalProfile {
  id: string;
  userId: string;
  hospitalName: string;
  registrationNumber: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website?: string;
  emergencyPhone?: string;
  bedCapacity?: number;
  verificationStatus: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  hospitalId: string;
  name: string;
  headDoctorName?: string;
  description?: string;
  floorOrWing?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StaffPermission =
  | 'view_authorized_records'
  | 'manage_appointments'
  | 'manage_departments'
  | 'request_consent'
  | 'view_reports';

export interface HospitalStaff {
  id: string;
  hospitalId: string;
  fullName: string;
  email: string;
  roleTitle: string;
  department: string;
  permissions: StaffPermission[];
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  patientMediId: string;
  title: string;
  category: RecordCategory;
  description: string;
  recordDate: string;
  authoredByUserId: string;
  authoredByRole: UserRole;
  doctorName?: string;
  hospitalName?: string;
  isClinicallyVerified: boolean;
  fhirResourceType?: string;
  attachment?: {
    storedName: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PrescriptionItem {
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  patientMediId: string;
  doctorId: string;
  doctorName: string;
  doctorQualification?: string;
  doctorRegistrationNumber?: string;
  hospitalName?: string;
  diagnosis: string;
  clinicalNotes?: string;
  medications: PrescriptionItem[];
  prescriptionDate: string;
  fhirResourceType: 'MedicationRequest';
  createdAt: string;
  updatedAt: string;
}

export interface Allergy {
  id: string;
  patientId: string;
  allergenName: string;
  severity: 'mild' | 'moderate' | 'severe' | 'life_threatening';
  reaction: string;
  notes?: string;
  recordedDate: string;
  verificationStatus: 'patient_reported' | 'clinically_verified';
  verifiedByDoctorName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Medication {
  id: string;
  patientId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  prescribingDoctor?: string;
  instructions?: string;
  active: boolean;
  source: 'prescription' | 'patient_reported';
  createdAt: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientMediId: string;
  doctorId: string;
  doctorName: string;
  specialization: string;
  hospitalId?: string;
  hospitalName?: string;
  date: string;
  timeSlot: string;
  reason: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'rejected';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Consent {
  id: string;
  patientId: string;
  patientName: string;
  patientMediId: string;
  requesterId: string;
  requesterRole: 'doctor' | 'hospital';
  requesterName: string;
  requesterDetail: string;
  requestedCategories: ConsentCategory[];
  approvedCategories: ConsentCategory[];
  purpose: string;
  status: 'pending' | 'approved' | 'rejected' | 'revoked' | 'expired';
  durationHours: number;
  expiresAt?: string;
  respondedAt?: string;
  revokedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmergencyToken {
  id: string;
  patientId: string;
  patientMediId: string;
  token: string;
  status: 'active' | 'revoked' | 'expired';
  expiresAt: string;
  sharedFields: {
    showName: boolean;
    showMediId: boolean;
    showBloodGroup: boolean;
    showEmergencyContact: boolean;
    showAllergies: boolean;
    showCriticalInfo: boolean;
    showInstructions: boolean;
  };
  accessCount: number;
  lastAccessedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type:
    | 'registration'
    | 'security'
    | 'appointment'
    | 'consent'
    | 'prescription'
    | 'report'
    | 'emergency_qr';
  title: string;
  message: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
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
  createdAt: string;
}

export interface PlatformSettings {
  id: string;
  defaultConsentDurationHours: number;
  maxEmergencyTokenHours: number;
  maxUploadSizeMb: number;
  requireDoctorVerification: boolean;
  requireHospitalVerification: boolean;
  updatedAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  organization?: string;
  message: string;
  createdAt: string;
}
