# LD Med-CARD (Lifetime Digital Med Cards)

**One Person. One Medical Identity. One Secure Health Record.**

A Lifetime Digital Med Cards and Secure Healthcare Information Management System built for **HACKSPARK 2026**.

---

## Core Principle

Every registered patient receives a unique Medi-ID (e.g., `MP-2026-000101`). Neither a Medi-ID nor a QR code ever provides unrestricted access to private medical records. Every clinician and hospital view is enforced server-side through patient-controlled, category-scoped, time-limited, revocable consent.

---

## Project Architecture & Folder Structure

```
MEDI-PROFILE/
├── server.ts                  # Express + Vite unified dev/production server (port 3000)
├── server/
│   ├── src/
│   │   ├── config/            # Dual-mode MongoDB Mongoose + local JSON persistence layer
│   │   ├── middleware/        # JWT auth, RBAC, security headers, NoSQL sanitizer, rate limiters
│   │   ├── models/            # Normalized Mongoose ODM schemas (including HospitalStaff)
│   │   ├── routes/            # Auth, Patient, Doctor, Hospital, Clinical, Admin, and Gemini AI APIs
│   │   ├── seed/              # Synthetic demo dataset seeder
│   │   ├── services/          # Gemini AI client, Medi-ID generator, multer confinement, audit logs
│   │   ├── types/             # Shared TypeScript domain interfaces
│   │   └── utils/             # Monorepo ZIP packager (createZip.ts -> MEDI-PROFILE-HACKSPARK-2026.zip)
│   └── tests/                 # Automated end-to-end API integration test suite
├── src/                       # React + TypeScript + Vite + Tailwind CSS web application
│   ├── components/            # PublicNavbar, PublicFooter, PortalLayout (with EN | தமிழ் toggle)
│   ├── context/               # In-memory JWT AuthContext & LanguageContext (English + Tamil)
│   ├── pages/                 # Public, Auth, Patient (with AI Assistant & Timeline), Doctor, Hospital, Admin
│   ├── services/              # Axios API client & authorized private file downloader
│   └── utils/                 # jsPDF generators for Digital Medi-ID Card & Prescriptions
├── apps/mobile/               # React Native + Expo Android app (Camera QR, SecureStore, AI Report, EN/தமிழ்)
├── docs/                      # Architecture, Audit Report, Database Schema, API, Security, User Guide, Submission
├── .env.example               # Environment variable template (no real secrets)
└── package.json               # Unified npm scripts
```

---

## Windows 10/11 & VS Code Installation Guide

### 1. Required Software
- **Node.js 20 LTS or newer**: https://nodejs.org/
- **Visual Studio Code**: https://code.visualstudio.com/
- **MongoDB Community Server 7+** (optional — if MongoDB is not running, the backend automatically persists to `./data/mediprofile-store.json`): https://www.mongodb.com/try/download/community
- **Expo Go** on Android (or Android Studio Emulator) for mobile testing.

### 2. Extract & Open in VS Code
1. Extract `MEDI-PROFILE-HACKSPARK-2026.zip` to `C:\Projects\MEDI-PROFILE`.
2. Open VS Code → `File` → `Open Folder` → select `MEDI-PROFILE-HACKSPARK-2026`.
3. Open an integrated PowerShell terminal (`Ctrl + ~`).

### 3. Configure Environment Variables
```powershell
Copy-Item .env.example .env
```
Edit `.env` and set:
- `JWT_SECRET` (strong random secret)
- `GEMINI_API_KEY` (Google AI Studio API key for the server-side English/Tamil AI Medical Report Assistant)
- `MONGODB_URI=mongodb://127.0.0.1:27017/mediprofile` (optional; falls back to local JSON store if omitted)

### 4. Start MongoDB (Optional)
```powershell
net start MongoDB
```

### 5. Install Dependencies & Seed Synthetic Demo Data
```powershell
npm install
npm run seed
```

### 6. Start Full-Stack Web & API Server
```powershell
npm run dev
```
Open **http://localhost:3000** in your browser.

### 7. Run Automated API Tests, Production Build & Export Clean ZIP
```powershell
npm test
npm run build
npm run build:zip
```

### 8. Start Android Expo App
```powershell
cd apps/mobile
npm install
# For Android Emulator (localhost maps to 10.0.2.2):
$env:EXPO_PUBLIC_API_URL="http://10.0.2.2:3000/api"
# For physical Android phone on same Wi-Fi, replace with your PC's LAN IP:
# $env:EXPO_PUBLIC_API_URL="http://192.168.1.X:3000/api"
npx expo start --android
```

### 9. Build Installable Android APK (EAS)
```powershell
cd apps/mobile
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

---

## Local Synthetic Demo Credentials

All seeded data is strictly synthetic. Never use these credentials in production.

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| Patient | `patient@demo.mediprofile.in` | `Patient@2026` | Arjun Mehta (`MP-2026-000101`) |
| Patient 2 | `priya@demo.mediprofile.in` | `Patient@2026` | Priya Nair (`MP-2026-000102`) |
| Patient 3 | `rohan@demo.mediprofile.in` | `Patient@2026` | Rohan Kulkarni (`MP-2026-000103`) |
| Doctor | `doctor@demo.mediprofile.in` | `Doctor@2026` | Dr. Ananya Sharma (Cardiology, Verified) |
| Doctor 2 | `dr.vikram@demo.mediprofile.in` | `Doctor@2026` | Dr. Vikram Desai (Internal Medicine, Verified) |
| Hospital | `hospital@demo.mediprofile.in` | `Hospital@2026` | Metro Care Multi-Specialty Hospital |
| Admin | `admin@demo.mediprofile.in` | `Admin@2026` | Overridden by `ADMIN_PASSWORD` env var |

---

## Documentation Index

- `docs/PROJECT_IMPROVEMENT_REPORT.md`
- `docs/PROJECT_OVERVIEW.md`
- `docs/SYSTEM_ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `docs/API_DOCUMENTATION.md`
- `docs/SECURITY.md`
- `docs/USER_GUIDE.md`
- `docs/HACKSPARK-SUBMISSION.md`
