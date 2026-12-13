# MEDI-PROFILE — REST API Documentation

Base URL: `/api` · Authentication: `Authorization: Bearer <JWT>`

## Authentication (`/api/auth`)
- `POST /api/auth/register` — Register `patient` (auto-generates unique Medi-ID), `doctor`, or `hospital`.
- `POST /api/auth/login` — Authenticate with bcrypt verification, issue signed JWT, record audit log & login alert.
- `POST /api/auth/logout` — Revoke active JWT ID (`jti`) on server.
- `GET /api/auth/me` — Retrieve authenticated user, role profile, and unread notification count.
- `PUT /api/auth/change-password` — Change password after verifying current password.
- `POST /api/auth/forgot-password` / `POST /api/auth/reset-password` — Time-limited reset code workflow.

## Patient (`/api/patients`) — Role: `patient`
- `GET /api/patients/dashboard` — Aggregated patient metrics, profile completion, allergies, pending consents, appointments.
- `GET /api/patients/profile` & `PUT /api/patients/profile` — View and update personal & emergency details.
- `GET /api/patients/medi-id` — Digital Medical Identity Card payload + QR data URL.
- `GET /api/patients/records` — Patient's medical records.
- `GET /api/patients/timeline` — Unified chronological clinical timeline merging medical records, digital prescriptions, allergies, and medications with category counts.
- `GET / POST / DELETE /api/patients/allergies` — Manage patient allergies.
- `GET / POST / PUT / DELETE /api/patients/medications` — Manage active and completed medications.
- `GET /api/patients/access-history` — Patient-visible audit log.
- `GET /api/patients/doctors` — Directory of verified doctors for booking.

## Doctor (`/api/doctors`) — Role: `doctor`
- `GET /api/doctors/dashboard`, `GET / PUT /api/doctors/profile`
- `GET /api/doctors/search?mediId=MP-2026-000101` — Identity confirmation & consent status only (no private history).
- `GET /api/doctors/patients` — List of patients granting active consent.
- `GET /api/doctors/patients/:patientId` — Consented clinical chart filtered strictly by `approvedCategories`.
- `POST /api/doctors/patients/:patientId/allergies` — Log a clinically verified allergy for a consented patient.
- `POST /api/doctors/access-request` — Submit patient consent request.
- `GET /api/doctors/audit-logs` — Doctor's own access log.

## Hospital (`/api/hospitals`) — Role: `hospital`
- `GET /api/hospitals/dashboard`, `GET / PUT /api/hospitals/profile`
- `GET / POST /api/hospitals/doctors` — List and onboard affiliated doctors.
- `GET / POST / DELETE /api/hospitals/departments` — Manage hospital departments.
- `GET / POST / PUT / DELETE /api/hospitals/staff` — Manage hospital staff members and granular role permissions (`manage_appointments`, `request_consent`, `view_reports`, `manage_departments`, `manage_doctors`).
- `GET /api/hospitals/patients/:patientId` — Consent-enforced authorized patient chart filtered by approved categories (audit-logged as `HOSPITAL_VIEWED_AUTHORIZED_PATIENT`).
- `GET /api/hospitals/appointments`, `GET / POST /api/hospitals/access-requests`, `GET /api/hospitals/reports`

## AI Medical Report Assistant (`/api/ai`) — Roles: `patient`, `doctor`, `hospital`
- `GET /api/ai/status` — Reports whether server-side `GEMINI_API_KEY` is configured, active model (`gemini-4-hydrogen`), and safety disclaimer.
- `POST /api/ai/explain-report` — Rate-limited server-side Gemini endpoint accepting either a saved `recordId` (ownership/consent verified), multipart PDF/PNG/JPG/TXT report upload (up to 5 MB), or raw `reportText`. Returns structured plain-language English & Tamil (`தமிழ்`) explanations, medical terminology glossary, section breakdown, and doctor discussion questions. Never diagnoses or prescribes; returns HTTP 503 honestly if `GEMINI_API_KEY` is unconfigured.

## Clinical, Consent & Emergency QR (`/api`)
- `GET / POST /api/consents` · `PUT /api/consents/:id/{approve|reject|revoke}`
- `POST /api/records` (supports multipart PDF/PNG/JPG upload) · `GET / PUT / DELETE /api/records/:id` · `GET /api/records/:id/file` (private authorized download)
- `POST / GET /api/prescriptions` · `GET /api/prescriptions/:id`
- `GET / POST /api/appointments` (prevents slot double-booking) · `PUT /api/appointments/:id`
- `GET /api/emergency/tokens` · `POST /api/emergency/generate` · `POST /api/emergency/revoke` · `GET /api/emergency/:token` (public responder view — logs access & notifies patient)
- `GET /api/notifications` · `PUT /api/notifications/:id/read` · `PUT /api/notifications/read-all`

## Administrator (`/api/admin`) — Role: `admin`
- `GET /api/admin/dashboard` — Real database KPIs and 3 chart breakdowns (User Role Distribution, Appointment Outcomes, Consent Governance Status).
- `GET /api/admin/users` · `PUT /api/admin/users/:id/status` · `PUT /api/admin/users/:id/role` (blocks self-role modification)
- `GET /api/admin/verifications` · `PUT /api/admin/verification/:id`
- `GET /api/admin/appointments` · `GET /api/admin/audit-logs` · `GET / PUT /api/admin/settings`
- `GET /api/project/download-zip` — Serves the packaged `MEDI-PROFILE-HACKSPARK-2026.zip` submission archive.
