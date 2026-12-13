# MEDI-PROFILE — Database Schema (MongoDB / Mongoose ODM)

All 14 core domain schemas are defined in `server/src/models/mongooseModels.ts` with unique indexes, foreign references, validation rules, and timestamps.

| # | Collection | Key Fields & Indexes |
|---|------------|----------------------|
| 1 | `User` | `id` (unique), `email` (unique, lowercase), `passwordHash` (bcrypt), `role` (`patient\|doctor\|hospital\|admin`), `status`, `verificationStatus` |
| 2 | `PatientProfile` | `userId` (unique), `mediId` (unique `MP-YYYY-XXXXXX`), `dateOfBirth`, `bloodGroup`, `address`, `emergencyContact*`, `criticalMedicalInfo`, `emergencyInstructions` |
| 3 | `DoctorProfile` | `userId` (unique), `qualification`, `specialization` (indexed), `registrationNumber` (unique), `hospitalId`, `availableSlots[]`, `verificationStatus` |
| 4 | `HospitalProfile` | `userId` (unique), `hospitalName`, `registrationNumber` (unique), `address`, `city`, `bedCapacity`, `verificationStatus` |
| 5 | `Department` | `hospitalId` (indexed), `name`, `headDoctorName`, `floorOrWing`, `active` |
| 6 | `MedicalRecord` | `patientId`, `patientMediId`, `title`, `category` (11 enums), `description`, `recordDate`, `isClinicallyVerified`, `fhirResourceType`, `attachment{storedName, originalName, mimeType, sizeBytes}` |
| 7 | `Prescription` | `patientId`, `doctorId`, `diagnosis`, `clinicalNotes`, `medications[{medicineName, dosage, frequency, duration, instructions}]`, `prescriptionDate`, `fhirResourceType: MedicationRequest` |
| 8 | `Allergy` | `patientId`, `allergenName`, `severity`, `reaction`, `verificationStatus` |
| 9 | `Medication` | `patientId`, `medicineName`, `dosage`, `frequency`, `startDate`, `active`, `source` |
| 10 | `Appointment` | `patientId`, `doctorId`, `hospitalId`, `date`, `timeSlot`, `status` (compound index `{doctorId, date, timeSlot}` prevents double-booking) |
| 11 | `Consent` | `patientId`, `requesterId`, `requesterRole`, `requestedCategories[]`, `approvedCategories[]`, `status`, `durationHours`, `expiresAt`, `revokedAt` |
| 12 | `EmergencyToken` | `patientId`, `token` (unique random cryptographic string), `status`, `expiresAt`, `sharedFields{}`, `accessCount`, `lastAccessedAt` |
| 13 | `Notification` | `userId`, `type`, `title`, `message`, `read`, `link` |
| 14 | `AuditLog` | `actorId`, `actorRole`, `action`, `resourceType`, `patientId`, `patientMediId`, `details`, `ipAddress`, `createdAt` |
