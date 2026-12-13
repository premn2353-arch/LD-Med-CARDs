# HACKSPARK 2026 — Official Project Submission

## Project Name
**MEDI-PROFILE** — A Unified Digital Medical Identity and Secure Healthcare Information Management System

## Tagline
*One Person. One Medical Identity. One Secure Health Record.*

## Real-World Problem Statement
Patient medical history is fragmented across hospitals, clinics, diagnostic labs, and physical papers. Patients forget medication names and dosages, doctors lack verified allergy alerts during consultations, emergency responders face dangerous delays identifying blood group and life-threatening drug allergies, and sharing medical records informally exposes sensitive personal health data with no revocation control.

## Proposed Solution
MEDI-PROFILE assigns each registered patient a unique **Medi-ID** (`MP-2026-XXXXXX`) linking their centralized clinical history, digital prescriptions, diagnostic reports, allergies, medications, and appointments behind a **server-enforced, patient-controlled consent engine** and a **revocable Emergency QR system**, accessible across Web and Android.

## Core Innovations
1. **Zero-Trust Medi-ID Architecture**: Searching a Medi-ID never exposes private records—it only initiates a purpose-bound, category-scoped consent request.
2. **Granular Category & Duration Consent**: Patients narrow permissions down to exact record categories (e.g., Allergies + Reports only) and revoke access instantaneously for both doctors and hospitals.
3. **Field-Selective, Revocable Emergency QR**: Cryptographically random expiring tokens expose only life-saving emergency fields selected by the patient, log every scan, and send immediate notifications.
4. **Bilingual AI Medical Report Assistant (English & தமிழ்)**: Server-side Google Gemini integration explains uploaded PDF/image lab reports and saved clinical records in plain English and Tamil with medical term glossaries and doctor discussion questions—strictly non-diagnostic and non-prescribing.
5. **Clinical Verification Provenance**: Patient-entered records and allergies are explicitly labeled *Patient Reported (Unverified)* versus *Clinically Verified* entries authored by verified doctors.

## Implemented Functionality vs. Future Scope
- **Implemented Today**: Full-stack Express + Mongoose/Persistent DB REST API, bcrypt + JWT auth with token revocation, 4 role-based web portals with English & Tamil language switcher, Unified Chronological Clinical Timeline, server-side Gemini AI Medical Report Assistant, Hospital Staff Permissions & Authorized Patient Viewer, Admin 3-chart Recharts analytics & role governance, PDF Medi-ID & Prescription exports, private file vault with path confinement, automated API test suite, native React Native Expo Android app (Expo Camera QR, SecureStore, AI Report Assistant, English/Tamil), and clean `MEDI-PROFILE-HACKSPARK-2026.zip` export.
- **Future Scope**: ABDM/FHIR R4 production gateway adapters, external SMS/email OTP delivery, biometric mobile unlock, and formal regulatory certification audits.

---

## 10-Slide PPT Content Outline
1. **Slide 1 — Title**: MEDI-PROFILE · *One Person. One Medical Identity. One Secure Health Record.* (HACKSPARK 2026)
2. **Slide 2 — The Problem**: Fragmented paper records, missing emergency allergy alerts, repeated diagnostics, zero patient visibility into data sharing.
3. **Slide 3 — Our Solution**: Unique Medi-ID + Centralized Vault + Patient-Controlled Consent + Revocable Emergency QR across Web & Android.
4. **Slide 4 — Core Security Innovation**: Why a Medi-ID or QR code never unlocks private medical history without consent.
5. **Slide 5 — Four Role Ecosystem**: Patient, Doctor, Hospital, and Administrator portals with distinct workflows and server-enforced RBAC.
6. **Slide 6 — Emergency QR Workflow**: Random revocable token → Responder scan → Selected emergency fields only → Instant audit log & patient alert.
7. **Slide 7 — System & Database Architecture**: React + Vite, React Native Expo, Express REST API, 14 normalized Mongoose schemas, FHIR-aligned resource metadata.
8. **Slide 8 — Security Engineering**: bcrypt hashing, revocable JWTs, NoSQL sanitization, private document confinement, rate limiting, full audit trail.
9. **Slide 9 — Live Product Demonstration**: End-to-end Medi-ID issuance, consent approval/revocation, digital prescription PDF, and Emergency QR scan.
10. **Slide 10 — Real-World Impact & Roadmap**: Safer emergency triage, zero duplicate testing, interoperability roadmap (FHIR R4, hospital EHR connectors).

---

## 3-Minute Project Presentation Speech
> "Good morning judges. Imagine arriving unconscious at an emergency room with a severe penicillin allergy. Today, your medical history is scattered across five clinics and crumpled paper prescriptions. Doctors either guess or repeat expensive tests—and if your records are shared online, you rarely know who viewed them or how to revoke access.
>
> That is why we built **MEDI-PROFILE**: *One Person. One Medical Identity. One Secure Health Record.*
>
> Every patient receives a unique Medi-ID, like `MP-2026-000101`, along with a downloadable Digital Medical Identity Card. Crucially, our core security principle is that **a Medi-ID or QR code alone never exposes private medical history**.
>
> When a verified doctor searches a patient's Medi-ID, they see only identity confirmation. To view clinical data, the doctor submits a consent request specifying exact categories—like Allergies and Lab Reports—and a time window. The patient can narrow those categories, approve, or revoke access in one click, and every single view or download is recorded in the patient's Access History.
>
> For emergencies, patients generate a cryptographically random, expiring, revocable Emergency QR token where they choose field-by-field what responders can see—such as blood group, life-threatening allergies, and emergency contact. Every scan is logged and alerts the patient immediately.
>
> MEDI-PROFILE is not a mockup. We built a complete full-stack platform with 4 role-based web portals—Patient, Doctor, Hospital, and Administrator—14 normalized MongoDB Mongoose models, a private validated document vault, PDF prescriptions, automated backend tests, and a native Android Expo app using Expo Camera and SecureStore. Thank you, and let's jump into our live demo."

---

## 2-Minute Live Demo Sequence
1. **0:00–0:25 (Patient Medi-ID & Emergency QR)**: Sign in as Demo Patient (`Arjun Mehta`). Show Medi-ID card (`MP-2026-000101`), click **Download PDF**, then open **Emergency QR** and click **Open Live Responder Preview** to show Penicillin anaphylaxis & blood group B+ while private history stays locked.
2. **0:25–0:55 (Consent Engine Live)**: Open **Consent Management**, approve Dr. Vikram Desai's pending request with selected categories, and show how Dr. Ananya Sharma's consent can be revoked in one click.
3. **0:55–1:25 (Doctor Clinical Workflow)**: Sign in as Demo Doctor (`Dr. Ananya Sharma`). Search `MP-2026-000102` (locked until consent!), then open **Authorized Records** for Arjun Mehta—highlight the red Penicillin allergy banner and issue a live **Digital Prescription** with PDF download.
4. **1:25–1:50 (Hospital & Admin Governance)**: Switch to Demo Admin (`Dr. Kavita Rao`). Show real database Recharts charts, verify pending doctor **Dr. Meera Iyer** in **Verification**, and open **Audit Logs** showing every action we just performed during the demo.
5. **1:50–2:00 (Wrap-up)**: Highlight the native Android Expo QR scanner app and downloadable complete monorepo archive.

---

## Frequently Asked Judge Questions & Answers
1. **Q: If someone steals a patient's Medi-ID number, can they see their medical records?**
   **A:** No. Looking up a Medi-ID returns only minimal identity confirmation and consent status. Every clinical API endpoint verifies an active, non-expired, non-revoked consent record on the server before returning any health data.
2. **Q: What if a patient loses their printed Emergency QR card?**
   **A:** The QR encodes a random revocable token—not static medical data. The patient clicks *Revoke Active QR Immediately* on web or Android, and any future scan of the lost card immediately returns HTTP 410 (Revoked).
3. **Q: How do you prevent unverified patient entries from misleading doctors?**
   **A:** Every medical record and allergy stores provenance (`isClinicallyVerified` / `verificationStatus`). Patient-entered entries are clearly labeled *Patient Reported (Unverified)*, while clinician-authored records show the verified physician's name and registration number.
4. **Q: Are you claiming HIPAA or ABDM compliance?**
   **A:** No—we deliberately avoid false compliance claims. We implemented strong foundational technical controls (bcrypt, revocable JWTs, RBAC, audit logging, private file confinement, FHIR resource typing) designed to support formal compliance integration in production.
