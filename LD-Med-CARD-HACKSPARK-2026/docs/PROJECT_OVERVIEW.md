# MEDI-PROFILE — Project Overview

## Vision
**One Person. One Medical Identity. One Secure Health Record.**

MEDI-PROFILE unifies fragmented patient medical history under a single, collision-checked digital identity (`MP-YYYY-XXXXXX`) while preserving strict patient sovereignty over clinical data sharing.

## Problem Statement
1. Clinical records are scattered across clinics, labs, hospitals, and paper files.
2. Patients often forget medication dosages, prior procedures, or allergy details.
3. Doctors treat patients without longitudinal context or verified allergy alerts.
4. Emergency responders lack rapid access to life-saving blood group and allergy details.
5. Sharing medical records informally risks exposing private history without revocation controls.

## Implemented Functionality
- **Unique Medi-ID Issuance & PDF Card**: Automatic unique ID generation, downloadable PDF card, print support, and QR identity code.
- **Role-Based Web Portals**: Complete Patient (14 pages), Doctor (8 pages), Hospital (7 pages), and Administrator (8 pages) portals with server-enforced RBAC.
- **Patient-Controlled Consent Engine**: Category-scoped, time-limited consent requests with patient approval, narrowing, rejection, automatic expiration, and instant revocation.
- **Revocable Emergency QR System**: Random cryptographic tokens exposing only patient-selected emergency fields, with scan logging and patient notifications.
- **Structured Medical History & Private File Vault**: 11 record categories with FHIR resource labels, verified vs patient-reported distinction, and private consent-checked PDF/image downloads.
- **Digital Prescriptions & Conflict-Free Appointments**: Multi-medication prescription authoring with PDF export and server-side slot double-booking prevention.
- **Android Mobile App**: React Native + Expo app using Expo Camera for QR scanning and Expo SecureStore for encrypted token storage.

## Future Scope (Not Claimed as Currently Implemented)
- Production national health exchange connectors (ABDM / HIE gateways) and formal regulatory certification audits (DPDP, HIPAA).
- Real-time SMS/email gateway integration (Twilio/SendGrid) for external notifications and OTP resets.
- Biometric authentication (fingerprint/FaceID) and offline encrypted SQLite sync on Android.
- Automated HL7 FHIR R4 Bundle export/import endpoints for hospital EHR software.
