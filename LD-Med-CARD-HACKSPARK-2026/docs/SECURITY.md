# MEDI-PROFILE — Security & Privacy Architecture

## Implemented Safeguards
1. **Password Security**: All user passwords are salted and hashed with `bcryptjs` (cost 10). Plaintext passwords are never stored or returned.
2. **JWT Authentication & Session Revocation**: Tokens are signed using `process.env.JWT_SECRET` (with cryptographically random runtime fallback) and include unique `jti` claims revoked on logout. Web frontend holds JWTs strictly in React memory; Android stores tokens in hardware-backed Expo SecureStore.
3. **Role-Based Access Control (RBAC)**: Every protected API route enforces `authenticate` and `authorizeRoles(...)`. Users cannot access another role's API or dashboard by changing URLs.
4. **Server-Side Consent Enforcement**: Doctors and hospitals cannot read patient charts, download reports, or issue prescriptions without an active, non-expired, non-revoked `Consent` record approving the specific requested category.
5. **Privacy-Conscious Emergency QR**: Emergency tokens use 192 bits of cryptographic randomness (`crypto.randomBytes(24)`), support expiration and instant revocation, expose only patient-selected emergency fields, log every scan to `AuditLog`, and alert the patient.
6. **Private Medical Document Vault**: Uploads validate MIME type (`application/pdf`, `image/png`, `image/jpeg`), extension allowlist, and 5 MB max size, rename files with UUIDs, enforce path-traversal confinement (`path.resolve` + base directory prefix check), and serve files solely via consent-verified `GET /api/records/:id/file`.
7. **Input Sanitization, Rate Limiting & Headers**: Middleware strips MongoDB `$` operator keys and prototype-pollution keys, applies rate limits on auth and emergency endpoints, sets `X-Content-Type-Options: nosniff` and `Referrer-Policy`, and enforces explicit CORS origin checks.

## Important Compliance Notice
MEDI-PROFILE is a hackathon healthcare technology platform built with synthetic demonstration data. It does **not** claim official certification or legal compliance with ABDM, DPDP, HIPAA, or GDPR without formal organizational audits, encrypted production infrastructure, and regulatory integration.
