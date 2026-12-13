import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['patient', 'doctor', 'hospital', 'admin'], required: true, index: true },
    phone: { type: String, trim: true },
    status: { type: String, enum: ['active', 'suspended', 'pending'], default: 'active' },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'verified' },
  },
  { timestamps: true }
);

const PatientProfileSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, unique: true, index: true },
    mediId: { type: String, required: true, unique: true, index: true },
    dateOfBirth: { type: String, required: true },
    gender: { type: String },
    bloodGroup: { type: String },
    address: { type: String, default: '' },
    emergencyContactName: { type: String, default: '' },
    emergencyContactPhone: { type: String, default: '' },
    emergencyContactRelation: { type: String },
    criticalMedicalInfo: { type: String },
    emergencyInstructions: { type: String },
    cardIssuedAt: { type: String, required: true },
  },
  { timestamps: true }
);

const DoctorProfileSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, unique: true, index: true },
    qualification: { type: String, required: true },
    specialization: { type: String, required: true, index: true },
    registrationNumber: { type: String, required: true, unique: true },
    hospitalId: { type: String, index: true },
    hospitalAffiliation: { type: String, required: true },
    department: { type: String },
    consultationFee: { type: Number },
    availableSlots: [{ type: String }],
    bio: { type: String },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    verifiedBy: { type: String },
    verifiedAt: { type: String },
  },
  { timestamps: true }
);

const HospitalProfileSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, unique: true, index: true },
    hospitalName: { type: String, required: true, index: true },
    registrationNumber: { type: String, required: true, unique: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    website: { type: String },
    emergencyPhone: { type: String },
    bedCapacity: { type: Number },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    verifiedBy: { type: String },
    verifiedAt: { type: String },
  },
  { timestamps: true }
);

const DepartmentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    hospitalId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    headDoctorName: { type: String },
    description: { type: String },
    floorOrWing: { type: String },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const HospitalStaffSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    hospitalId: { type: String, required: true, index: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    roleTitle: { type: String, required: true },
    department: { type: String, required: true },
    permissions: [{ type: String }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

const MedicalRecordSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    patientMediId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'illness', 'surgery', 'admission', 'consultation', 'prescription',
        'lab_report', 'diagnostic_report', 'allergy', 'medication', 'vaccination', 'family_history',
      ],
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    recordDate: { type: String, required: true },
    authoredByUserId: { type: String, required: true },
    authoredByRole: { type: String, enum: ['patient', 'doctor', 'hospital', 'admin'], required: true },
    doctorName: { type: String },
    hospitalName: { type: String },
    isClinicallyVerified: { type: Boolean, default: false },
    fhirResourceType: { type: String },
    attachment: {
      storedName: String,
      originalName: String,
      mimeType: String,
      sizeBytes: Number,
    },
  },
  { timestamps: true }
);

const PrescriptionSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    patientMediId: { type: String, required: true, index: true },
    doctorId: { type: String, required: true, index: true },
    doctorName: { type: String, required: true },
    doctorQualification: { type: String },
    doctorRegistrationNumber: { type: String },
    hospitalName: { type: String },
    diagnosis: { type: String, required: true },
    clinicalNotes: { type: String },
    medications: [
      {
        medicineName: { type: String, required: true },
        dosage: { type: String, required: true },
        frequency: { type: String, required: true },
        duration: { type: String, required: true },
        instructions: { type: String },
      },
    ],
    prescriptionDate: { type: String, required: true },
    fhirResourceType: { type: String, default: 'MedicationRequest' },
  },
  { timestamps: true }
);

const AllergySchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    allergenName: { type: String, required: true },
    severity: { type: String, enum: ['mild', 'moderate', 'severe', 'life_threatening'], required: true },
    reaction: { type: String, required: true },
    notes: { type: String },
    recordedDate: { type: String, required: true },
    verificationStatus: { type: String, enum: ['patient_reported', 'clinically_verified'], default: 'patient_reported' },
    verifiedByDoctorName: { type: String },
  },
  { timestamps: true }
);

const MedicationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    medicineName: { type: String, required: true },
    dosage: { type: String, required: true },
    frequency: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String },
    prescribingDoctor: { type: String },
    instructions: { type: String },
    active: { type: Boolean, default: true },
    source: { type: String, enum: ['prescription', 'patient_reported'], default: 'patient_reported' },
  },
  { timestamps: true }
);

const AppointmentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    patientMediId: { type: String, required: true },
    doctorId: { type: String, required: true, index: true },
    doctorName: { type: String, required: true },
    specialization: { type: String, required: true },
    hospitalId: { type: String, index: true },
    hospitalName: { type: String },
    date: { type: String, required: true, index: true },
    timeSlot: { type: String, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['scheduled', 'confirmed', 'completed', 'cancelled', 'rejected'], default: 'scheduled' },
    notes: { type: String },
  },
  { timestamps: true }
);
AppointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });

const ConsentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    patientName: { type: String, required: true },
    patientMediId: { type: String, required: true },
    requesterId: { type: String, required: true, index: true },
    requesterRole: { type: String, enum: ['doctor', 'hospital'], required: true },
    requesterName: { type: String, required: true },
    requesterDetail: { type: String, required: true },
    requestedCategories: [{ type: String }],
    approvedCategories: [{ type: String }],
    purpose: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'revoked', 'expired'], default: 'pending', index: true },
    durationHours: { type: Number, default: 72 },
    expiresAt: { type: String },
    respondedAt: { type: String },
    revokedAt: { type: String },
  },
  { timestamps: true }
);

const EmergencyTokenSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    patientId: { type: String, required: true, index: true },
    patientMediId: { type: String, required: true },
    token: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ['active', 'revoked', 'expired'], default: 'active' },
    expiresAt: { type: String, required: true },
    sharedFields: {
      showName: { type: Boolean, default: true },
      showMediId: { type: Boolean, default: true },
      showBloodGroup: { type: Boolean, default: true },
      showEmergencyContact: { type: Boolean, default: true },
      showAllergies: { type: Boolean, default: true },
      showCriticalInfo: { type: Boolean, default: true },
      showInstructions: { type: Boolean, default: true },
    },
    accessCount: { type: Number, default: 0 },
    lastAccessedAt: { type: String },
  },
  { timestamps: true }
);

const NotificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ['registration', 'security', 'appointment', 'consent', 'prescription', 'report', 'emergency_qr'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
    link: { type: String },
  },
  { timestamps: true }
);

const AuditLogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    actorId: { type: String, index: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    resourceId: { type: String },
    patientId: { type: String, index: true },
    patientMediId: { type: String, index: true },
    details: { type: String, required: true },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

const PlatformSettingsSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    defaultConsentDurationHours: { type: Number, default: 72 },
    maxEmergencyTokenHours: { type: Number, default: 720 },
    maxUploadSizeMb: { type: Number, default: 5 },
    requireDoctorVerification: { type: Boolean, default: true },
    requireHospitalVerification: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ContactInquirySchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    organization: { type: String },
    message: { type: String, required: true },
  },
  { timestamps: true }
);

export const MongooseModels = {
  users: mongoose.models.User || mongoose.model('User', UserSchema),
  patientProfiles: mongoose.models.PatientProfile || mongoose.model('PatientProfile', PatientProfileSchema),
  doctorProfiles: mongoose.models.DoctorProfile || mongoose.model('DoctorProfile', DoctorProfileSchema),
  hospitalProfiles: mongoose.models.HospitalProfile || mongoose.model('HospitalProfile', HospitalProfileSchema),
  departments: mongoose.models.Department || mongoose.model('Department', DepartmentSchema),
  hospitalStaff: mongoose.models.HospitalStaff || mongoose.model('HospitalStaff', HospitalStaffSchema),
  medicalRecords: mongoose.models.MedicalRecord || mongoose.model('MedicalRecord', MedicalRecordSchema),
  prescriptions: mongoose.models.Prescription || mongoose.model('Prescription', PrescriptionSchema),
  allergies: mongoose.models.Allergy || mongoose.model('Allergy', AllergySchema),
  medications: mongoose.models.Medication || mongoose.model('Medication', MedicationSchema),
  appointments: mongoose.models.Appointment || mongoose.model('Appointment', AppointmentSchema),
  consents: mongoose.models.Consent || mongoose.model('Consent', ConsentSchema),
  emergencyTokens: mongoose.models.EmergencyToken || mongoose.model('EmergencyToken', EmergencyTokenSchema),
  notifications: mongoose.models.Notification || mongoose.model('Notification', NotificationSchema),
  auditLogs: mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema),
  platformSettings: mongoose.models.PlatformSettings || mongoose.model('PlatformSettings', PlatformSettingsSchema),
  contactInquiries: mongoose.models.ContactInquiry || mongoose.model('ContactInquiry', ContactInquirySchema),
} as const;
