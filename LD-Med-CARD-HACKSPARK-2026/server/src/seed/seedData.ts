import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../config/database.ts';

export async function seedSyntheticDemoData(forceReset = false): Promise<{ seeded: boolean; message: string }> {
  const existingUsers = await db.users.count();
  if (existingUsers > 0 && !forceReset) {
    const existingStaff = await db.hospitalStaff.count();
    if (existingStaff === 0) {
      const nowIso = new Date().toISOString();
      const backfillStaff = [
        {
          id: 'staff-01',
          hospitalId: 'usr-hosp-01',
          fullName: 'Nurse Kavitha Sundaram',
          email: 'kavitha.triage@metrocare-demo.example.org',
          roleTitle: 'Emergency Triage Lead',
          department: 'Emergency & Trauma Unit',
          permissions: ['view_authorized_records', 'request_consent'] as const,
          status: 'active' as const,
        },
        {
          id: 'staff-02',
          hospitalId: 'usr-hosp-01',
          fullName: 'Ramesh Natarajan',
          email: 'ramesh.him@metrocare-demo.example.org',
          roleTitle: 'Health Information Officer',
          department: 'Medical Records & Compliance',
          permissions: ['view_authorized_records', 'request_consent', 'view_reports'] as const,
          status: 'active' as const,
        },
        {
          id: 'staff-03',
          hospitalId: 'usr-hosp-01',
          fullName: 'Deepa Krishnan',
          email: 'deepa.ops@metrocare-demo.example.org',
          roleTitle: 'Outpatient Coordinator',
          department: 'Cardiology & Interventional Care',
          permissions: ['manage_appointments', 'manage_departments'] as const,
          status: 'active' as const,
        },
      ];
      for (const s of backfillStaff) {
        await db.hospitalStaff.create({
          ...s,
          permissions: [...s.permissions],
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }
    return { seeded: false, message: 'Database already contains data. Skipping automatic seed.' };
  }

  if (forceReset) {
    await Promise.all([
      db.users.clearAll(),
      db.patientProfiles.clearAll(),
      db.doctorProfiles.clearAll(),
      db.hospitalProfiles.clearAll(),
      db.departments.clearAll(),
      db.hospitalStaff.clearAll(),
      db.medicalRecords.clearAll(),
      db.prescriptions.clearAll(),
      db.allergies.clearAll(),
      db.medications.clearAll(),
      db.appointments.clearAll(),
      db.consents.clearAll(),
      db.emergencyTokens.clearAll(),
      db.notifications.clearAll(),
      db.auditLogs.clearAll(),
      db.platformSettings.clearAll(),
    ]);
  }

  const now = new Date();
  const iso = (daysOffset = 0, hoursOffset = 0) =>
    new Date(now.getTime() + daysOffset * 86400000 + hoursOffset * 3600000).toISOString();
  const dateOnly = (daysOffset = 0) => iso(daysOffset).slice(0, 10);

  const demoPatientHash = await bcrypt.hash('Patient@2026', 10);
  const demoDoctorHash = await bcrypt.hash('Doctor@2026', 10);
  const demoHospitalHash = await bcrypt.hash('Hospital@2026', 10);
  const adminPassword = process.env.ADMIN_PASSWORD?.trim() || 'Admin@2026';
  const demoAdminHash = await bcrypt.hash(adminPassword, 10);

  // Platform settings
  await db.platformSettings.create({
    id: 'settings-default',
    defaultConsentDurationHours: 72,
    maxEmergencyTokenHours: 720,
    maxUploadSizeMb: 5,
    requireDoctorVerification: true,
    requireHospitalVerification: true,
    updatedAt: iso(),
  });

  // 1. Administrator
  const adminId = 'usr-admin-01';
  await db.users.create({
    id: adminId,
    fullName: 'Dr. Kavita Rao (System Admin)',
    email: 'admin@demo.mediprofile.in',
    passwordHash: demoAdminHash,
    role: 'admin',
    phone: '+91-98000-00001',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-60),
    updatedAt: iso(-1),
  });

  // 2. Hospitals (1 Verified Demo Hospital + 1 Pending Hospital for Admin Verification Demo)
  const hosp1UserId = 'usr-hosp-01';
  await db.users.create({
    id: hosp1UserId,
    fullName: 'Metro Care Multi-Specialty Hospital',
    email: 'hospital@demo.mediprofile.in',
    passwordHash: demoHospitalHash,
    role: 'hospital',
    phone: '+91-22-4890-1200',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-55),
    updatedAt: iso(-2),
  });

  const hosp1Id = 'hosp-01';
  await db.hospitalProfiles.create({
    id: hosp1Id,
    userId: hosp1UserId,
    hospitalName: 'Metro Care Multi-Specialty Hospital',
    registrationNumber: 'HOSP-MH-2026-8841',
    address: '42 Health Corridor, Bandra Kurla Complex',
    city: 'Mumbai',
    phone: '+91-22-4890-1200',
    email: 'hospital@demo.mediprofile.in',
    website: 'https://metrocare-demo.example.org',
    emergencyPhone: '+91-22-4890-1911',
    bedCapacity: 320,
    verificationStatus: 'verified',
    verifiedBy: adminId,
    verifiedAt: iso(-50),
    createdAt: iso(-55),
    updatedAt: iso(-2),
  });

  const hosp2UserId = 'usr-hosp-02';
  await db.users.create({
    id: hosp2UserId,
    fullName: 'Sunrise Regional Diagnostics & Clinic',
    email: 'sunrise@demo.mediprofile.in',
    passwordHash: demoHospitalHash,
    role: 'hospital',
    phone: '+91-80-4122-9000',
    status: 'active',
    verificationStatus: 'pending',
    createdAt: iso(-3),
    updatedAt: iso(-3),
  });

  await db.hospitalProfiles.create({
    id: 'hosp-02',
    userId: hosp2UserId,
    hospitalName: 'Sunrise Regional Diagnostics & Clinic',
    registrationNumber: 'HOSP-KA-2026-4412',
    address: '18 Indiranagar 100ft Road',
    city: 'Bengaluru',
    phone: '+91-80-4122-9000',
    email: 'sunrise@demo.mediprofile.in',
    emergencyPhone: '+91-80-4122-9911',
    bedCapacity: 85,
    verificationStatus: 'pending',
    createdAt: iso(-3),
    updatedAt: iso(-3),
  });

  // Departments for Metro Care Hospital
  const departmentsData = [
    { id: 'dept-01', name: 'Cardiology & Interventional Care', headDoctorName: 'Dr. Ananya Sharma', floorOrWing: 'Wing A, Floor 3', description: 'Non-invasive and interventional cardiac diagnostics and care.' },
    { id: 'dept-02', name: 'Internal Medicine', headDoctorName: 'Dr. Vikram Desai', floorOrWing: 'Wing B, Floor 2', description: 'Primary adult consultation, chronic disease management, and preventive care.' },
    { id: 'dept-03', name: 'Orthopedics & Sports Medicine', headDoctorName: 'Dr. Siddharth Menon', floorOrWing: 'Wing C, Floor 1', description: 'Joint care, trauma orthopedics, and post-surgical rehabilitation.' },
    { id: 'dept-04', name: 'Emergency & Trauma Unit', headDoctorName: 'Dr. Neha Kulkarni', floorOrWing: 'Ground Floor, Gate 1', description: '24x7 emergency resuscitation and LD Med-CARD QR triage desk.' },
  ];
  for (const d of departmentsData) {
    await db.departments.create({
      ...d,
      hospitalId: hosp1UserId,
      active: true,
      createdAt: iso(-45),
      updatedAt: iso(-10),
    });
  }

  // Hospital Staff & Permissions for Metro Care Hospital
  const hospitalStaffData = [
    {
      id: 'staff-01',
      fullName: 'Nurse Kavitha Sundaram',
      email: 'kavitha.triage@metrocare-demo.example.org',
      roleTitle: 'Emergency Triage Lead',
      department: 'Emergency & Trauma Unit',
      permissions: ['view_authorized_records', 'request_consent'] as const,
      status: 'active' as const,
    },
    {
      id: 'staff-02',
      fullName: 'Ramesh Natarajan',
      email: 'ramesh.him@metrocare-demo.example.org',
      roleTitle: 'Health Information Officer',
      department: 'Medical Records & Compliance',
      permissions: ['view_authorized_records', 'request_consent', 'view_reports'] as const,
      status: 'active' as const,
    },
    {
      id: 'staff-03',
      fullName: 'Deepa Krishnan',
      email: 'deepa.ops@metrocare-demo.example.org',
      roleTitle: 'Outpatient Coordinator',
      department: 'Cardiology & Interventional Care',
      permissions: ['manage_appointments', 'manage_departments'] as const,
      status: 'active' as const,
    },
  ];
  for (const s of hospitalStaffData) {
    await db.hospitalStaff.create({
      ...s,
      hospitalId: hosp1UserId,
      permissions: [...s.permissions],
      createdAt: iso(-40),
      updatedAt: iso(-5),
    });
  }

  // 3. Doctors (2 Verified Demo Doctors + 1 Pending Doctor for Verification Demo)
  const doc1UserId = 'usr-doc-01';
  await db.users.create({
    id: doc1UserId,
    fullName: 'Dr. Ananya Sharma',
    email: 'doctor@demo.mediprofile.in',
    passwordHash: demoDoctorHash,
    role: 'doctor',
    phone: '+91-98201-44510',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-50),
    updatedAt: iso(-2),
  });

  await db.doctorProfiles.create({
    id: 'doc-prof-01',
    userId: doc1UserId,
    qualification: 'MBBS, MD (Cardiology)',
    specialization: 'Cardiology',
    registrationNumber: 'NMC-IND-2018-45120',
    hospitalId: hosp1UserId,
    hospitalAffiliation: 'Metro Care Multi-Specialty Hospital',
    department: 'Cardiology & Interventional Care',
    consultationFee: 900,
    availableSlots: ['09:30 AM', '10:30 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM'],
    bio: 'Senior Consultant Cardiologist specializing in preventive cardiology, hypertension management, and echocardiographic diagnostics.',
    verificationStatus: 'verified',
    verifiedBy: adminId,
    verifiedAt: iso(-48),
    createdAt: iso(-50),
    updatedAt: iso(-2),
  });

  const doc2UserId = 'usr-doc-02';
  await db.users.create({
    id: doc2UserId,
    fullName: 'Dr. Vikram Desai',
    email: 'dr.vikram@demo.mediprofile.in',
    passwordHash: demoDoctorHash,
    role: 'doctor',
    phone: '+91-98201-77892',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-46),
    updatedAt: iso(-3),
  });

  await db.doctorProfiles.create({
    id: 'doc-prof-02',
    userId: doc2UserId,
    qualification: 'MBBS, MD (Internal Medicine)',
    specialization: 'Internal Medicine',
    registrationNumber: 'NMC-IND-2016-31894',
    hospitalId: hosp1UserId,
    hospitalAffiliation: 'Metro Care Multi-Specialty Hospital',
    department: 'Internal Medicine',
    consultationFee: 700,
    availableSlots: ['09:00 AM', '10:00 AM', '11:00 AM', '01:30 PM', '04:00 PM'],
    bio: 'Consultant Physician focused on metabolic disorders, respiratory asthma care, and longitudinal patient records.',
    verificationStatus: 'verified',
    verifiedBy: adminId,
    verifiedAt: iso(-44),
    createdAt: iso(-46),
    updatedAt: iso(-3),
  });

  const doc3UserId = 'usr-doc-03';
  await db.users.create({
    id: doc3UserId,
    fullName: 'Dr. Meera Iyer',
    email: 'dr.meera@demo.mediprofile.in',
    passwordHash: demoDoctorHash,
    role: 'doctor',
    phone: '+91-98450-11209',
    status: 'active',
    verificationStatus: 'pending',
    createdAt: iso(-2),
    updatedAt: iso(-2),
  });

  await db.doctorProfiles.create({
    id: 'doc-prof-03',
    userId: doc3UserId,
    qualification: 'MBBS, MS (Orthopedics)',
    specialization: 'Orthopedics',
    registrationNumber: 'NMC-IND-2021-88910',
    hospitalId: hosp1UserId,
    hospitalAffiliation: 'Metro Care Multi-Specialty Hospital',
    department: 'Orthopedics & Sports Medicine',
    consultationFee: 850,
    availableSlots: ['10:00 AM', '12:00 PM', '03:00 PM'],
    bio: 'Orthopedic specialist awaiting platform credential verification.',
    verificationStatus: 'pending',
    createdAt: iso(-2),
    updatedAt: iso(-2),
  });

  // 4. Synthetic Demo Patients (3 Patients)
  const pat1UserId = 'usr-pat-01';
  const pat2UserId = 'usr-pat-02';
  const pat3UserId = 'usr-pat-03';

  await db.users.create({
    id: pat1UserId,
    fullName: 'Arjun Mehta',
    email: 'patient@demo.mediprofile.in',
    passwordHash: demoPatientHash,
    role: 'patient',
    phone: '+91-98111-23456',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-40),
    updatedAt: iso(-1),
  });
  await db.patientProfiles.create({
    id: 'pat-prof-01',
    userId: pat1UserId,
    mediId: 'MP-2026-000101',
    dateOfBirth: '1992-07-14',
    gender: 'Male',
    bloodGroup: 'B+',
    address: 'Flat 604, Sea Breeze Residency, Worli, Mumbai 400018',
    emergencyContactName: 'Sneha Mehta',
    emergencyContactPhone: '+91-98111-23499',
    emergencyContactRelation: 'Spouse',
    criticalMedicalInfo: 'Mild persistent asthma (carries Salbutamol inhaler); Stage 1 essential hypertension managed on Telmisartan.',
    emergencyInstructions: 'Avoid all beta-lactam / Penicillin antibiotics due to documented anaphylactic reaction. Notify spouse immediately.',
    cardIssuedAt: dateOnly(-40),
    createdAt: iso(-40),
    updatedAt: iso(-1),
  });

  await db.users.create({
    id: pat2UserId,
    fullName: 'Priya Nair',
    email: 'priya@demo.mediprofile.in',
    passwordHash: demoPatientHash,
    role: 'patient',
    phone: '+91-98470-65432',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-35),
    updatedAt: iso(-4),
  });
  await db.patientProfiles.create({
    id: 'pat-prof-02',
    userId: pat2UserId,
    mediId: 'MP-2026-000102',
    dateOfBirth: '1988-11-23',
    gender: 'Female',
    bloodGroup: 'O+',
    address: '21 Palm Grove Layout, Koramangala, Bengaluru 560034',
    emergencyContactName: 'Rajesh Nair',
    emergencyContactPhone: '+91-98470-65400',
    emergencyContactRelation: 'Brother',
    criticalMedicalInfo: 'Hypothyroidism managed with daily Levothyroxine 50mcg.',
    emergencyInstructions: 'Check TSH panel if hospitalized; avoid sulfonamide antibiotics.',
    cardIssuedAt: dateOnly(-35),
    createdAt: iso(-35),
    updatedAt: iso(-4),
  });

  await db.users.create({
    id: pat3UserId,
    fullName: 'Rohan Kulkarni',
    email: 'rohan@demo.mediprofile.in',
    passwordHash: demoPatientHash,
    role: 'patient',
    phone: '+91-97654-32109',
    status: 'active',
    verificationStatus: 'verified',
    createdAt: iso(-28),
    updatedAt: iso(-5),
  });
  await db.patientProfiles.create({
    id: 'pat-prof-03',
    userId: pat3UserId,
    mediId: 'MP-2026-000103',
    dateOfBirth: '1996-03-09',
    gender: 'Male',
    bloodGroup: 'A-',
    address: '14 Deccan Gymkhana, Pune 411004',
    emergencyContactName: 'Sunita Kulkarni',
    emergencyContactPhone: '+91-97654-32100',
    emergencyContactRelation: 'Mother',
    criticalMedicalInfo: 'History of right ACL reconstruction (2024). Rare A- blood group.',
    emergencyInstructions: 'Confirm cross-matched A- blood availability prior to any surgical intervention.',
    cardIssuedAt: dateOnly(-28),
    createdAt: iso(-28),
    updatedAt: iso(-5),
  });

  // 5. Allergies
  await db.allergies.create({
    id: 'alg-01',
    patientId: pat1UserId,
    allergenName: 'Penicillin & Amoxicillin',
    severity: 'life_threatening',
    reaction: 'Anaphylaxis, airway swelling, generalized urticaria',
    notes: 'Confirmed via immunology testing in 2022. Use macrolide alternatives.',
    recordedDate: '2022-05-11',
    verificationStatus: 'clinically_verified',
    verifiedByDoctorName: 'Dr. Ananya Sharma',
    createdAt: iso(-38),
    updatedAt: iso(-38),
  });
  await db.allergies.create({
    id: 'alg-02',
    patientId: pat1UserId,
    allergenName: 'Peanuts',
    severity: 'severe',
    reaction: 'Throat tightness and hives within 15 minutes of ingestion',
    notes: 'Patient avoids all tree-nut cross-contaminated foods.',
    recordedDate: '2019-09-02',
    verificationStatus: 'clinically_verified',
    verifiedByDoctorName: 'Dr. Vikram Desai',
    createdAt: iso(-36),
    updatedAt: iso(-36),
  });
  await db.allergies.create({
    id: 'alg-03',
    patientId: pat2UserId,
    allergenName: 'Sulfonamide Antibiotics',
    severity: 'moderate',
    reaction: 'Maculopapular rash and fever',
    notes: 'Documented during 2023 UTI treatment.',
    recordedDate: '2023-08-19',
    verificationStatus: 'clinically_verified',
    verifiedByDoctorName: 'Dr. Vikram Desai',
    createdAt: iso(-30),
    updatedAt: iso(-30),
  });
  await db.allergies.create({
    id: 'alg-04',
    patientId: pat3UserId,
    allergenName: 'House Dust Mites',
    severity: 'mild',
    reaction: 'Allergic rhinitis and nasal congestion',
    notes: 'Seasonal flare-ups managed with antihistamines.',
    recordedDate: '2025-01-12',
    verificationStatus: 'patient_reported',
    createdAt: iso(-20),
    updatedAt: iso(-20),
  });

  // 6. Medical Records
  const records = [
    {
      id: 'rec-01',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      title: 'Preventive Cardiology Evaluation & Resting ECG',
      category: 'consultation' as const,
      description: 'Baseline blood pressure recorded at 136/86 mmHg. 12-lead ECG shows normal sinus rhythm at 72 bpm with no ischemic changes. Advised DASH diet, 30 min daily aerobic exercise, and Telmisartan 40mg OD.',
      recordDate: dateOnly(-18),
      authoredByUserId: doc1UserId,
      authoredByRole: 'doctor' as const,
      doctorName: 'Dr. Ananya Sharma',
      hospitalName: 'Metro Care Multi-Specialty Hospital',
      isClinicallyVerified: true,
      fhirResourceType: 'Encounter',
      createdAt: iso(-18),
      updatedAt: iso(-18),
    },
    {
      id: 'rec-02',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      title: 'Comprehensive Lipid Profile & HbA1c Lab Panel',
      category: 'lab_report' as const,
      description: 'Fasting Total Cholesterol: 184 mg/dL, LDL: 108 mg/dL, HDL: 52 mg/dL, Triglycerides: 118 mg/dL. HbA1c: 5.4% (normal glycemic range). Renal function eGFR > 90.',
      recordDate: dateOnly(-21),
      authoredByUserId: doc1UserId,
      authoredByRole: 'doctor' as const,
      doctorName: 'Dr. Ananya Sharma',
      hospitalName: 'Metro Care Multi-Specialty Hospital',
      isClinicallyVerified: true,
      fhirResourceType: 'DiagnosticReport',
      createdAt: iso(-21),
      updatedAt: iso(-21),
    },
    {
      id: 'rec-03',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      title: 'Adult Influenza & Hepatitis B Booster Immunization',
      category: 'vaccination' as const,
      description: 'Quadrivalent inactivated influenza vaccine (0.5mL IM left deltoid) administered without adverse reaction. Next booster due in 12 months.',
      recordDate: dateOnly(-90),
      authoredByUserId: doc2UserId,
      authoredByRole: 'doctor' as const,
      doctorName: 'Dr. Vikram Desai',
      hospitalName: 'Metro Care Multi-Specialty Hospital',
      isClinicallyVerified: true,
      fhirResourceType: 'Immunization',
      createdAt: iso(-90),
      updatedAt: iso(-90),
    },
    {
      id: 'rec-04',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      title: 'Appendectomy (Laparoscopic)',
      category: 'surgery' as const,
      description: 'Uncomplicated laparoscopic appendectomy performed under general anesthesia. Full recovery within 2 weeks; sutures removed on day 10.',
      recordDate: '2021-04-15',
      authoredByUserId: pat1UserId,
      authoredByRole: 'patient' as const,
      hospitalName: 'City General Hospital (Historical Entry)',
      isClinicallyVerified: false,
      fhirResourceType: 'Procedure',
      createdAt: iso(-39),
      updatedAt: iso(-39),
    },
    {
      id: 'rec-05',
      patientId: pat2UserId,
      patientMediId: 'MP-2026-000102',
      title: 'Thyroid Function Panel (TSH, Free T3, Free T4)',
      category: 'diagnostic_report' as const,
      description: 'Serum TSH: 2.35 mIU/L (well controlled on Levothyroxine 50mcg). Free T4: 1.2 ng/dL. Repeat test scheduled in 6 months.',
      recordDate: dateOnly(-12),
      authoredByUserId: doc2UserId,
      authoredByRole: 'doctor' as const,
      doctorName: 'Dr. Vikram Desai',
      hospitalName: 'Metro Care Multi-Specialty Hospital',
      isClinicallyVerified: true,
      fhirResourceType: 'DiagnosticReport',
      createdAt: iso(-12),
      updatedAt: iso(-12),
    },
    {
      id: 'rec-06',
      patientId: pat3UserId,
      patientMediId: 'MP-2026-000103',
      title: 'Right Knee Arthroscopic ACL Reconstruction Follow-Up',
      category: 'surgery' as const,
      description: 'Post-op month 18 clinical check: full range of motion restored (0–135 deg), Lachman test negative. Cleared for non-contact running.',
      recordDate: dateOnly(-25),
      authoredByUserId: doc2UserId,
      authoredByRole: 'doctor' as const,
      doctorName: 'Dr. Vikram Desai',
      hospitalName: 'Metro Care Multi-Specialty Hospital',
      isClinicallyVerified: true,
      fhirResourceType: 'Procedure',
      createdAt: iso(-25),
      updatedAt: iso(-25),
    },
  ];
  for (const r of records) {
    await db.medicalRecords.create(r);
  }

  // 7. Prescriptions
  await db.prescriptions.create({
    id: 'rx-01',
    patientId: pat1UserId,
    patientMediId: 'MP-2026-000101',
    doctorId: doc1UserId,
    doctorName: 'Dr. Ananya Sharma',
    doctorQualification: 'MBBS, MD (Cardiology)',
    doctorRegistrationNumber: 'NMC-IND-2018-45120',
    hospitalName: 'Metro Care Multi-Specialty Hospital',
    diagnosis: 'Stage 1 Essential Hypertension & Mild Persistent Asthma',
    clinicalNotes: 'Monitor home blood pressure twice weekly. Avoid NSAIDs where possible. Follow up in 4 weeks with BP log.',
    medications: [
      {
        medicineName: 'Telmisartan',
        dosage: '40 mg',
        frequency: 'Once daily (morning)',
        duration: '90 days',
        instructions: 'Take after breakfast with water. Do not skip doses.',
      },
      {
        medicineName: 'Salbutamol Metered-Dose Inhaler',
        dosage: '100 mcg / puff',
        frequency: '1–2 puffs as needed (PRN)',
        duration: 'Rescue therapy',
        instructions: 'Use for acute wheezing or pre-exercise if advised. Rinse mouth after use.',
      },
    ],
    prescriptionDate: dateOnly(-18),
    fhirResourceType: 'MedicationRequest',
    createdAt: iso(-18),
    updatedAt: iso(-18),
  });

  await db.prescriptions.create({
    id: 'rx-02',
    patientId: pat2UserId,
    patientMediId: 'MP-2026-000102',
    doctorId: doc2UserId,
    doctorName: 'Dr. Vikram Desai',
    doctorQualification: 'MBBS, MD (Internal Medicine)',
    doctorRegistrationNumber: 'NMC-IND-2016-31894',
    hospitalName: 'Metro Care Multi-Specialty Hospital',
    diagnosis: 'Primary Hypothyroidism (Euthyroid on Replacement)',
    clinicalNotes: 'Continue current dosage. Separate from calcium or iron supplements by at least 4 hours.',
    medications: [
      {
        medicineName: 'Levothyroxine Sodium',
        dosage: '50 mcg',
        frequency: 'Once daily',
        duration: '180 days',
        instructions: 'Take on an empty stomach 45 minutes before breakfast.',
      },
    ],
    prescriptionDate: dateOnly(-12),
    fhirResourceType: 'MedicationRequest',
    createdAt: iso(-12),
    updatedAt: iso(-12),
  });

  // 8. Medications
  await db.medications.create({
    id: 'med-01',
    patientId: pat1UserId,
    medicineName: 'Telmisartan',
    dosage: '40 mg',
    frequency: 'Once daily (morning)',
    startDate: dateOnly(-18),
    endDate: dateOnly(72),
    prescribingDoctor: 'Dr. Ananya Sharma',
    instructions: 'Take after breakfast. Track morning BP readings.',
    active: true,
    source: 'prescription',
    createdAt: iso(-18),
    updatedAt: iso(-18),
  });
  await db.medications.create({
    id: 'med-02',
    patientId: pat1UserId,
    medicineName: 'Salbutamol Inhaler',
    dosage: '100 mcg',
    frequency: 'As needed (rescue)',
    startDate: dateOnly(-18),
    prescribingDoctor: 'Dr. Ananya Sharma',
    instructions: 'Carry during travel and exercise.',
    active: true,
    source: 'prescription',
    createdAt: iso(-18),
    updatedAt: iso(-18),
  });
  await db.medications.create({
    id: 'med-03',
    patientId: pat2UserId,
    medicineName: 'Levothyroxine Sodium',
    dosage: '50 mcg',
    frequency: 'Once daily (empty stomach)',
    startDate: dateOnly(-12),
    endDate: dateOnly(168),
    prescribingDoctor: 'Dr. Vikram Desai',
    instructions: '45 minutes before breakfast.',
    active: true,
    source: 'prescription',
    createdAt: iso(-12),
    updatedAt: iso(-12),
  });

  // 9. Consents
  await db.consents.create({
    id: 'con-01',
    patientId: pat1UserId,
    patientName: 'Arjun Mehta',
    patientMediId: 'MP-2026-000101',
    requesterId: doc1UserId,
    requesterRole: 'doctor',
    requesterName: 'Dr. Ananya Sharma',
    requesterDetail: 'Cardiology · Metro Care Multi-Specialty Hospital',
    requestedCategories: ['medical_history', 'prescriptions', 'reports', 'allergies', 'medications'],
    approvedCategories: ['medical_history', 'prescriptions', 'reports', 'allergies', 'medications'],
    purpose: 'Ongoing hypertension follow-up and cardiac care review',
    status: 'approved',
    durationHours: 720,
    expiresAt: iso(25),
    respondedAt: iso(-5),
    createdAt: iso(-6),
    updatedAt: iso(-5),
  });

  await db.consents.create({
    id: 'con-02',
    patientId: pat1UserId,
    patientName: 'Arjun Mehta',
    patientMediId: 'MP-2026-000101',
    requesterId: doc2UserId,
    requesterRole: 'doctor',
    requesterName: 'Dr. Vikram Desai',
    requesterDetail: 'Internal Medicine · Metro Care Multi-Specialty Hospital',
    requestedCategories: ['medical_history', 'allergies', 'reports'],
    approvedCategories: [],
    purpose: 'Pre-consultation review for upcoming annual preventive wellness visit',
    status: 'pending',
    durationHours: 72,
    createdAt: iso(-1),
    updatedAt: iso(-1),
  });

  await db.consents.create({
    id: 'con-03',
    patientId: pat2UserId,
    patientName: 'Priya Nair',
    patientMediId: 'MP-2026-000102',
    requesterId: doc2UserId,
    requesterRole: 'doctor',
    requesterName: 'Dr. Vikram Desai',
    requesterDetail: 'Internal Medicine · Metro Care Multi-Specialty Hospital',
    requestedCategories: ['medical_history', 'prescriptions', 'reports', 'allergies', 'medications'],
    approvedCategories: ['medical_history', 'prescriptions', 'reports', 'allergies', 'medications'],
    purpose: 'Thyroid panel monitoring and prescription renewal',
    status: 'approved',
    durationHours: 360,
    expiresAt: iso(12),
    respondedAt: iso(-3),
    createdAt: iso(-4),
    updatedAt: iso(-3),
  });

  // 10. Appointments
  await db.appointments.create({
    id: 'apt-01',
    patientId: pat1UserId,
    patientName: 'Arjun Mehta',
    patientMediId: 'MP-2026-000101',
    doctorId: doc1UserId,
    doctorName: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    hospitalId: hosp1UserId,
    hospitalName: 'Metro Care Multi-Specialty Hospital',
    date: dateOnly(2),
    timeSlot: '10:30 AM',
    reason: '4-week blood pressure follow-up & ECG review',
    status: 'confirmed',
    notes: 'Bring home BP log from last 14 days.',
    createdAt: iso(-3),
    updatedAt: iso(-2),
  });

  await db.appointments.create({
    id: 'apt-02',
    patientId: pat2UserId,
    patientName: 'Priya Nair',
    patientMediId: 'MP-2026-000102',
    doctorId: doc2UserId,
    doctorName: 'Dr. Vikram Desai',
    specialization: 'Internal Medicine',
    hospitalId: hosp1UserId,
    hospitalName: 'Metro Care Multi-Specialty Hospital',
    date: dateOnly(1),
    timeSlot: '11:00 AM',
    reason: 'Annual thyroid & vitamin D review',
    status: 'scheduled',
    createdAt: iso(-2),
    updatedAt: iso(-2),
  });

  await db.appointments.create({
    id: 'apt-03',
    patientId: pat3UserId,
    patientName: 'Rohan Kulkarni',
    patientMediId: 'MP-2026-000103',
    doctorId: doc1UserId,
    doctorName: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    hospitalId: hosp1UserId,
    hospitalName: 'Metro Care Multi-Specialty Hospital',
    date: dateOnly(0),
    timeSlot: '02:00 PM',
    reason: 'Pre-marathon cardiac fitness clearance',
    status: 'confirmed',
    createdAt: iso(-4),
    updatedAt: iso(-1),
  });

  // 11. Active Emergency Token for Patient 1
  const demoEmergencyToken = `emg_${crypto.randomBytes(20).toString('hex')}`;
  await db.emergencyTokens.create({
    id: 'emg-tok-01',
    patientId: pat1UserId,
    patientMediId: 'MP-2026-000101',
    token: demoEmergencyToken,
    status: 'active',
    expiresAt: iso(30),
    sharedFields: {
      showName: true,
      showMediId: true,
      showBloodGroup: true,
      showEmergencyContact: true,
      showAllergies: true,
      showCriticalInfo: true,
      showInstructions: true,
    },
    accessCount: 1,
    lastAccessedAt: iso(-2),
    createdAt: iso(-10),
    updatedAt: iso(-2),
  });

  // 12. Notifications
  const notifications = [
    {
      id: 'ntf-01',
      userId: pat1UserId,
      type: 'consent' as const,
      title: 'New Record Access Request',
      message: 'Dr. Vikram Desai (Internal Medicine) requested 72-hour access to your Medical History, Allergies, and Reports.',
      read: false,
      link: '/patient/consents',
      createdAt: iso(-1),
    },
    {
      id: 'ntf-02',
      userId: pat1UserId,
      type: 'appointment' as const,
      title: 'Appointment Confirmed',
      message: `Your cardiology follow-up with Dr. Ananya Sharma on ${dateOnly(2)} at 10:30 AM is confirmed.`,
      read: false,
      link: '/patient/appointments',
      createdAt: iso(-2),
    },
    {
      id: 'ntf-03',
      userId: pat1UserId,
      type: 'prescription' as const,
      title: 'New Digital Prescription Issued',
      message: 'Dr. Ananya Sharma issued a digital prescription for Telmisartan 40mg and Salbutamol Inhaler.',
      read: true,
      link: '/patient/prescriptions',
      createdAt: iso(-18),
    },
    {
      id: 'ntf-04',
      userId: doc1UserId,
      type: 'consent' as const,
      title: 'Patient Consent Approved',
      message: 'Arjun Mehta (MP-2026-000101) approved your consent request for 30 days.',
      read: false,
      link: '/doctor/records',
      createdAt: iso(-5),
    },
    {
      id: 'ntf-05',
      userId: adminId,
      type: 'security' as const,
      title: 'Pending Verification Requests',
      message: '1 doctor (Dr. Meera Iyer) and 1 hospital (Sunrise Regional Diagnostics) are awaiting credential verification.',
      read: false,
      link: '/admin/verification',
      createdAt: iso(-2),
    },
  ];
  for (const n of notifications) {
    await db.notifications.create(n);
  }

  // 13. Audit Logs
  const logs = [
    {
      id: 'aud-01',
      actorId: pat1UserId,
      actorName: 'Arjun Mehta',
      actorRole: 'patient' as const,
      action: 'CONSENT_APPROVED',
      resourceType: 'Consent',
      resourceId: 'con-01',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      details: 'Approved Dr. Ananya Sharma for 5 record categories (720h window).',
      ipAddress: '10.0.14.22',
      createdAt: iso(-5),
    },
    {
      id: 'aud-02',
      actorId: doc1UserId,
      actorName: 'Dr. Ananya Sharma',
      actorRole: 'doctor' as const,
      action: 'PRESCRIPTION_CREATED',
      resourceType: 'Prescription',
      resourceId: 'rx-01',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      details: 'Issued digital prescription for Stage 1 Essential Hypertension.',
      ipAddress: '10.0.21.8',
      createdAt: iso(-18),
    },
    {
      id: 'aud-03',
      actorName: 'Emergency Responder Scan',
      actorRole: 'anonymous_emergency' as const,
      action: 'EMERGENCY_QR_ACCESSED',
      resourceType: 'EmergencyToken',
      resourceId: 'emg-tok-01',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      details: 'Emergency QR card viewed via revocable token; only patient-selected emergency fields exposed.',
      ipAddress: '10.0.55.4',
      createdAt: iso(-2),
    },
    {
      id: 'aud-04',
      actorId: doc2UserId,
      actorName: 'Dr. Vikram Desai',
      actorRole: 'doctor' as const,
      action: 'CONSENT_REQUESTED',
      resourceType: 'Consent',
      resourceId: 'con-02',
      patientId: pat1UserId,
      patientMediId: 'MP-2026-000101',
      details: 'Requested access to medical_history, allergies, reports (72h).',
      ipAddress: '10.0.21.14',
      createdAt: iso(-1),
    },
    {
      id: 'aud-05',
      actorId: adminId,
      actorName: 'Dr. Kavita Rao (System Admin)',
      actorRole: 'admin' as const,
      action: 'HOSPITAL_VERIFIED',
      resourceType: 'HospitalProfile',
      resourceId: hosp1Id,
      details: 'Verified Metro Care Multi-Specialty Hospital (HOSP-MH-2026-8841).',
      ipAddress: '10.0.1.5',
      createdAt: iso(-50),
    },
  ];
  for (const l of logs) {
    await db.auditLogs.create(l);
  }

  return { seeded: true, message: 'Synthetic demo dataset seeded successfully.' };
}
