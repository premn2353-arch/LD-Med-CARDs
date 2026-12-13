import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDatabase, db } from '../src/config/database.ts';
import { seedSyntheticDemoData } from '../src/seed/seedData.ts';
import { createApp } from '../../server.ts';

async function jsonReq(baseUrl: string, path: string, options: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function runTests() {
  process.env.MONGODB_URI = 'local';
  await connectDatabase();
  await seedSyntheticDemoData(true);

  const app = await createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  let passed = 0;
  async function test(name: string, fn: () => Promise<void>) {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  }

  try {
    console.log('\nRunning MEDI-PROFILE End-to-End API Integration Tests...\n');

    let newPatientToken = '';
    let newPatientId = '';
    let newPatientMediId = '';
    let doctorToken = '';
    let adminToken = '';

    await test('1. Patient registration generates unique Medi-ID (MP-YYYY-XXXXXX)', async () => {
      const res = await jsonReq(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          role: 'patient',
          fullName: 'Test Patient One',
          email: 'qa.patient@demo.mediprofile.in',
          phone: '+91-90000-11111',
          password: 'SecurePassword@2026',
          dateOfBirth: '1994-05-20',
          bloodGroup: 'AB+',
          address: '10 Test Avenue',
          emergencyContactName: 'Emergency Kin',
          emergencyContactPhone: '+91-90000-22222',
        }),
      });
      assert.equal(res.status, 201);
      assert.match(res.body.profile.mediId, /^MP-\d{4}-\d{6}$/);
      assert.ok(res.body.token);
      newPatientToken = res.body.token;
      newPatientId = res.body.user.id;
      newPatientMediId = res.body.profile.mediId;
    });

    await test('2. Login, /api/auth/me, and RBAC boundary enforcement', async () => {
      const me = await jsonReq(baseUrl, '/api/auth/me', {}, newPatientToken);
      assert.equal(me.status, 200);
      assert.equal(me.body.user.role, 'patient');

      // Patient must be blocked from Admin & Doctor routes
      const adminAttempt = await jsonReq(baseUrl, '/api/admin/dashboard', {}, newPatientToken);
      assert.equal(adminAttempt.status, 403);

      const doctorAttempt = await jsonReq(baseUrl, '/api/doctors/dashboard', {}, newPatientToken);
      assert.equal(doctorAttempt.status, 403);
    });

    await test('3. Doctor login & strict denial of unconsented patient records', async () => {
      const docLogin = await jsonReq(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'doctor@demo.mediprofile.in', password: 'Doctor@2026' }),
      });
      assert.equal(docLogin.status, 200);
      doctorToken = docLogin.body.token;

      // Searching Medi-ID returns identity only, no clinical records
      const lookup = await jsonReq(baseUrl, `/api/doctors/search?mediId=${newPatientMediId}`, {}, doctorToken);
      assert.equal(lookup.status, 200);
      assert.equal(lookup.body.patient.consentStatus, 'none');

      // Direct clinical record access must fail with 403 Forbidden
      const unconsented = await jsonReq(baseUrl, `/api/doctors/patients/${newPatientId}`, {}, doctorToken);
      assert.equal(unconsented.status, 403);
    });

    let consentId = '';
    await test('4. Doctor requests consent -> Patient approves selected categories', async () => {
      const reqConsent = await jsonReq(
        baseUrl,
        '/api/doctors/access-request',
        {
          method: 'POST',
          body: JSON.stringify({
            mediId: newPatientMediId,
            categories: ['medical_history', 'prescriptions', 'allergies'],
            purpose: 'QA Cardiology Consultation',
            durationHours: 48,
          }),
        },
        doctorToken
      );
      assert.equal(reqConsent.status, 201);
      consentId = reqConsent.body.consent.id;

      const approve = await jsonReq(
        baseUrl,
        `/api/consents/${consentId}/approve`,
        {
          method: 'PUT',
          body: JSON.stringify({
            approvedCategories: ['medical_history', 'prescriptions', 'allergies'],
            durationHours: 24,
          }),
        },
        newPatientToken
      );
      assert.equal(approve.status, 200);
      assert.equal(approve.body.consent.status, 'approved');
    });

    await test('5. Consented doctor creates clinical record & digital prescription', async () => {
      const chart = await jsonReq(baseUrl, `/api/doctors/patients/${newPatientId}`, {}, doctorToken);
      assert.equal(chart.status, 200);
      assert.equal(chart.body.patient.mediId, newPatientMediId);

      const rec = await jsonReq(
        baseUrl,
        '/api/records',
        {
          method: 'POST',
          body: JSON.stringify({
            patientId: newPatientId,
            title: 'QA Cardiac Assessment',
            category: 'consultation',
            description: 'Normal sinus rhythm, vitals stable.',
          }),
        },
        doctorToken
      );
      assert.equal(rec.status, 201);
      assert.equal(rec.body.record.isClinicallyVerified, true);

      const rx = await jsonReq(
        baseUrl,
        '/api/prescriptions',
        {
          method: 'POST',
          body: JSON.stringify({
            patientId: newPatientId,
            diagnosis: 'Mild Vitamin D Deficiency',
            medications: [
              {
                medicineName: 'Cholecalciferol',
                dosage: '60000 IU',
                frequency: 'Once weekly',
                duration: '8 weeks',
                instructions: 'After meal',
              },
            ],
          }),
        },
        doctorToken
      );
      assert.equal(rx.status, 201);
    });

    await test('6. Patient consent revocation immediately blocks doctor access (403)', async () => {
      const revoke = await jsonReq(baseUrl, `/api/consents/${consentId}/revoke`, { method: 'PUT' }, newPatientToken);
      assert.equal(revoke.status, 200);
      assert.equal(revoke.body.consent.status, 'revoked');

      const blocked = await jsonReq(baseUrl, `/api/doctors/patients/${newPatientId}`, {}, doctorToken);
      assert.equal(blocked.status, 403);
    });

    await test('7. Emergency QR generation, field-selective responder validation, and revocation (410)', async () => {
      const gen = await jsonReq(
        baseUrl,
        '/api/emergency/generate',
        {
          method: 'POST',
          body: JSON.stringify({
            expiresInHours: 24,
            sharedFields: {
              showName: true,
              showMediId: true,
              showBloodGroup: true,
              showEmergencyContact: true,
              showAllergies: true,
              showCriticalInfo: false,
              showInstructions: false,
            },
          }),
        },
        newPatientToken
      );
      assert.equal(gen.status, 201);
      const emgToken = gen.body.token.token;
      const emgId = gen.body.token.id;

      // Public scan works & hides disabled fields
      const scan = await jsonReq(baseUrl, `/api/emergency/${emgToken}`);
      assert.equal(scan.status, 200);
      assert.equal(scan.body.emergencyProfile.bloodGroup, 'AB+');
      assert.equal(scan.body.emergencyProfile.criticalMedicalInfo, null);

      // Revoke & confirm HTTP 410 Gone
      const rev = await jsonReq(
        baseUrl,
        '/api/emergency/revoke',
        { method: 'POST', body: JSON.stringify({ tokenId: emgId }) },
        newPatientToken
      );
      assert.equal(rev.status, 200);

      const scanAfterRevoke = await jsonReq(baseUrl, `/api/emergency/${emgToken}`);
      assert.equal(scanAfterRevoke.status, 410);
    });

    await test('8. Appointment booking & double-booking conflict prevention (409)', async () => {
      const docs = await jsonReq(baseUrl, '/api/patients/doctors', {}, newPatientToken);
      const firstDoc = docs.body.doctors[0];
      assert.ok(firstDoc);

      const slotDate = '2027-01-15';
      const firstBook = await jsonReq(
        baseUrl,
        '/api/appointments',
        {
          method: 'POST',
          body: JSON.stringify({
            doctorId: firstDoc.doctorId,
            date: slotDate,
            timeSlot: '09:30 AM',
            reason: 'Initial QA visit',
          }),
        },
        newPatientToken
      );
      assert.equal(firstBook.status, 201);

      // Booking identical doctor + date + slot must be rejected with 409 Conflict
      const dupBook = await jsonReq(
        baseUrl,
        '/api/appointments',
        {
          method: 'POST',
          body: JSON.stringify({
            doctorId: firstDoc.doctorId,
            date: slotDate,
            timeSlot: '09:30 AM',
            reason: 'Duplicate slot attempt',
          }),
        },
        newPatientToken
      );
      assert.equal(dupBook.status, 409);
    });

    await test('9. Admin dashboard metrics, verification approval, and audit logs', async () => {
      const adminLogin = await jsonReq(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@demo.mediprofile.in', password: process.env.ADMIN_PASSWORD || 'Admin@2026' }),
      });
      assert.equal(adminLogin.status, 200);
      adminToken = adminLogin.body.token;

      const dash = await jsonReq(baseUrl, '/api/admin/dashboard', {}, adminToken);
      assert.equal(dash.status, 200);
      assert.ok(dash.body.metrics.totalPatients >= 4);

      const verifs = await jsonReq(baseUrl, '/api/admin/verifications', {}, adminToken);
      const pending = verifs.body.verifications.find((v: any) => v.verificationStatus === 'pending');
      assert.ok(pending);

      const approveDoc = await jsonReq(
        baseUrl,
        `/api/admin/verification/${pending.id}`,
        { method: 'PUT', body: JSON.stringify({ status: 'verified' }) },
        adminToken
      );
      assert.equal(approveDoc.status, 200);

      const logs = await jsonReq(baseUrl, '/api/admin/audit-logs', {}, adminToken);
      assert.equal(logs.status, 200);
      assert.ok(logs.body.logs.length > 5);
    });

    await test('10. Unified patient timeline merges records, prescriptions, allergies, and medications', async () => {
      const timelineRes = await jsonReq(baseUrl, '/api/patients/timeline', {}, newPatientToken);
      assert.equal(timelineRes.status, 200);
      assert.ok(Array.isArray(timelineRes.body.timeline));
      assert.ok(timelineRes.body.counts.records >= 1);
      assert.ok(timelineRes.body.counts.prescriptions >= 1);
      assert.ok(timelineRes.body.timeline.some((item: any) => item.eventType === 'record'));
      assert.ok(timelineRes.body.timeline.some((item: any) => item.eventType === 'prescription'));
    });

    let hospitalToken = '';
    await test('11. Hospital staff permissions CRUD works end-to-end', async () => {
      const hospLogin = await jsonReq(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'hospital@demo.mediprofile.in', password: 'Hospital@2026' }),
      });
      assert.equal(hospLogin.status, 200);
      hospitalToken = hospLogin.body.token;

      const listRes = await jsonReq(baseUrl, '/api/hospitals/staff', {}, hospitalToken);
      assert.equal(listRes.status, 200);
      assert.ok(Array.isArray(listRes.body.staff));

      const createRes = await jsonReq(
        baseUrl,
        '/api/hospitals/staff',
        {
          method: 'POST',
          body: JSON.stringify({
            fullName: 'QA Staff Member',
            email: 'qa.staff@metrocare.in',
            roleTitle: 'Records Coordinator',
            department: 'Medical Records',
            permissions: ['manage_appointments', 'view_reports'],
          }),
        },
        hospitalToken
      );
      assert.equal(createRes.status, 201);
      const staffId = createRes.body.staffMember.id;

      const updateRes = await jsonReq(
        baseUrl,
        `/api/hospitals/staff/${staffId}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            permissions: ['manage_appointments', 'request_consent', 'view_reports'],
            isActive: true,
          }),
        },
        hospitalToken
      );
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.staffMember.permissions.length, 3);

      const delRes = await jsonReq(baseUrl, `/api/hospitals/staff/${staffId}`, { method: 'DELETE' }, hospitalToken);
      assert.equal(delRes.status, 200);
    });

    await test('12. Hospital authorized patient viewer strictly enforces active patient consent (403 -> 200)', async () => {
      const denied = await jsonReq(baseUrl, `/api/hospitals/patients/${newPatientId}`, {}, hospitalToken);
      assert.equal(denied.status, 403);

      const reqConsent = await jsonReq(
        baseUrl,
        '/api/hospitals/access-requests',
        {
          method: 'POST',
          body: JSON.stringify({
            mediId: newPatientMediId,
            categories: ['medical_history', 'prescriptions', 'allergies'],
            purpose: 'QA Admission Verification',
            durationHours: 24,
          }),
        },
        hospitalToken
      );
      assert.equal(reqConsent.status, 201);
      const hospConsentId = reqConsent.body.consent.id;

      const approve = await jsonReq(
        baseUrl,
        `/api/consents/${hospConsentId}/approve`,
        {
          method: 'PUT',
          body: JSON.stringify({
            approvedCategories: ['medical_history', 'allergies'],
            durationHours: 24,
          }),
        },
        newPatientToken
      );
      assert.equal(approve.status, 200);

      const allowed = await jsonReq(baseUrl, `/api/hospitals/patients/${newPatientId}`, {}, hospitalToken);
      assert.equal(allowed.status, 200);
      assert.equal(allowed.body.patient.mediId, newPatientMediId);
      assert.equal(allowed.body.prescriptions.length, 0); // not in approvedCategories
    });

    await test('13. Admin role governance blocks self-change (400) and updates another user role (200)', async () => {
      const usersRes = await jsonReq(baseUrl, '/api/admin/users', {}, adminToken);
      assert.equal(usersRes.status, 200);
      const adminUser = usersRes.body.users.find((u: any) => u.email === 'admin@demo.mediprofile.in');
      assert.ok(adminUser);

      const selfChange = await jsonReq(
        baseUrl,
        `/api/admin/users/${adminUser.id}/role`,
        { method: 'PUT', body: JSON.stringify({ role: 'patient' }) },
        adminToken
      );
      assert.equal(selfChange.status, 400);

      const roleUpdate = await jsonReq(
        baseUrl,
        `/api/admin/users/${newPatientId}/role`,
        { method: 'PUT', body: JSON.stringify({ role: 'doctor' }) },
        adminToken
      );
      assert.equal(roleUpdate.status, 200);
      assert.equal(roleUpdate.body.user.role, 'doctor');

      // Revert role back to patient before logout test
      const revert = await jsonReq(
        baseUrl,
        `/api/admin/users/${newPatientId}/role`,
        { method: 'PUT', body: JSON.stringify({ role: 'patient' }) },
        adminToken
      );
      assert.equal(revert.status, 200);
    });

    await test('14. AI Medical Report Assistant enforces auth (401), validation (400), and exposes status', async () => {
      const statusRes = await jsonReq(baseUrl, '/api/ai/status', {}, newPatientToken);
      assert.equal(statusRes.status, 200);
      assert.equal(statusRes.body.model, 'gemini-4-hydrogen');
      assert.ok(typeof statusRes.body.disclaimer === 'string' && statusRes.body.disclaimer.length > 10);

      const unauthRes = await jsonReq(baseUrl, '/api/ai/explain-report', {
        method: 'POST',
        body: JSON.stringify({ reportText: 'HbA1c 6.8%' }),
      });
      assert.equal(unauthRes.status, 401);

      const emptyRes = await jsonReq(
        baseUrl,
        '/api/ai/explain-report',
        { method: 'POST', body: JSON.stringify({}) },
        newPatientToken
      );
      assert.equal(emptyRes.status, 400);
    });

    await test('15. Smart Emergency QR token entropy, bounds validation, single-active rotation, and field-level privacy', async () => {
      // Reject out-of-bounds expiration windows (0, negative, > 2160)
      const zeroExp = await jsonReq(
        baseUrl,
        '/api/emergency/generate',
        { method: 'POST', body: JSON.stringify({ expiresInHours: 0 }) },
        newPatientToken
      );
      assert.equal(zeroExp.status, 400);

      const overExp = await jsonReq(
        baseUrl,
        '/api/emergency/generate',
        { method: 'POST', body: JSON.stringify({ expiresInHours: 5000 }) },
        newPatientToken
      );
      assert.equal(overExp.status, 400);

      // Generate token 1 with 12h expiry and strict field suppression
      const gen1 = await jsonReq(
        baseUrl,
        '/api/emergency/generate',
        {
          method: 'POST',
          body: JSON.stringify({
            expiresInHours: 12,
            sharedFields: {
              showName: false,
              showMediId: false,
              showBloodGroup: true,
              showEmergencyContact: false,
              showAllergies: false,
              showCriticalInfo: false,
              showInstructions: false,
            },
          }),
        },
        newPatientToken
      );
      assert.equal(gen1.status, 201);
      const t1 = gen1.body.token;
      assert.match(t1.token, /^emg_[a-f0-9]{48}$/);
      assert.ok(typeof t1.qrDataUrl === 'string' && t1.qrDataUrl.startsWith('data:image/png;base64,'));

      // Verify exact expiration timestamp math (12h = 43,200,000 ms +/- 5s)
      const deltaMs = new Date(t1.expiresAt).getTime() - new Date(t1.createdAt).getTime();
      assert.ok(Math.abs(deltaMs - 12 * 3600000) < 5000, `Expected ~12h expiry delta, got ${deltaMs}ms`);

      // Verify responder sees ONLY permitted fields and NEVER private history/prescriptions
      const scan1 = await jsonReq(baseUrl, `/api/emergency/${t1.token}`);
      assert.equal(scan1.status, 200);
      const ep = scan1.body.emergencyProfile;
      assert.equal(ep.patientName, 'Hidden by Patient');
      assert.equal(ep.mediId, 'Hidden by Patient');
      assert.equal(ep.bloodGroup, 'AB+');
      assert.equal(ep.emergencyContact, null);
      assert.equal(ep.allergies, null);
      assert.equal(ep.criticalMedicalInfo, null);
      assert.equal(ep.emergencyInstructions, null);
      assert.equal('records' in ep, false);
      assert.equal('prescriptions' in ep, false);

      // Generating a 2nd token must automatically revoke token 1
      const gen2 = await jsonReq(
        baseUrl,
        '/api/emergency/generate',
        { method: 'POST', body: JSON.stringify({ expiresInHours: 24 }) },
        newPatientToken
      );
      assert.equal(gen2.status, 201);
      assert.notEqual(gen2.body.token.token, t1.token);

      const scan1AfterRotation = await jsonReq(baseUrl, `/api/emergency/${t1.token}`);
      assert.equal(scan1AfterRotation.status, 410);

      // Backdate token 2 expiration timestamp in DB and confirm automatic expiration (410)
      await db.emergencyTokens.updateById(gen2.body.token.id, {
        expiresAt: new Date(Date.now() - 60000).toISOString(),
      });
      const scan2Expired = await jsonReq(baseUrl, `/api/emergency/${gen2.body.token.token}`);
      assert.equal(scan2Expired.status, 410);
      const updatedToken2 = await db.emergencyTokens.findById(gen2.body.token.id);
      assert.equal(updatedToken2?.status, 'expired');
    });

    await test('16. Patient-controlled consent permissions enforce category validation, state machine, hospital Rx gate, and expiry', async () => {
      // Invalid consent category rejected
      const badCat = await jsonReq(
        baseUrl,
        '/api/doctors/access-request',
        {
          method: 'POST',
          body: JSON.stringify({
            mediId: newPatientMediId,
            categories: ['invalid_scope'],
            purpose: 'Invalid scope probe',
          }),
        },
        doctorToken
      );
      assert.equal(badCat.status, 400);

      // Hospital without 'prescriptions' consent is blocked from GET /api/prescriptions/:id (403)
      const patRxList = await jsonReq(baseUrl, '/api/prescriptions', {}, newPatientToken);
      assert.equal(patRxList.status, 200);
      assert.ok(patRxList.body.prescriptions.length >= 1);
      const rxId = patRxList.body.prescriptions[0].id;
      const hospRxAttempt = await jsonReq(baseUrl, `/api/prescriptions/${rxId}`, {}, hospitalToken);
      assert.equal(hospRxAttempt.status, 403);

      // Doctor requests multiple categories, patient narrows approval to ONLY 'allergies'
      const narrowReq = await jsonReq(
        baseUrl,
        '/api/doctors/access-request',
        {
          method: 'POST',
          body: JSON.stringify({
            mediId: newPatientMediId,
            categories: ['medical_history', 'reports', 'allergies'],
            purpose: 'Narrowed Scope Verification',
            durationHours: 12,
          }),
        },
        doctorToken
      );
      assert.equal(narrowReq.status, 201);
      const narrowId = narrowReq.body.consent.id;

      // Cannot revoke a pending consent before approval
      const prematureRevoke = await jsonReq(baseUrl, `/api/consents/${narrowId}/revoke`, { method: 'PUT' }, newPatientToken);
      assert.equal(prematureRevoke.status, 400);

      // Approve ONLY 'allergies' for 6h
      const narrowApprove = await jsonReq(
        baseUrl,
        `/api/consents/${narrowId}/approve`,
        {
          method: 'PUT',
          body: JSON.stringify({ approvedCategories: ['allergies'], durationHours: 6 }),
        },
        newPatientToken
      );
      assert.equal(narrowApprove.status, 200);
      const narrowDelta =
        new Date(narrowApprove.body.consent.expiresAt).getTime() -
        new Date(narrowApprove.body.consent.respondedAt).getTime();
      assert.ok(Math.abs(narrowDelta - 6 * 3600000) < 5000);

      // Cannot reject an already-approved consent
      const lateReject = await jsonReq(baseUrl, `/api/consents/${narrowId}/reject`, { method: 'PUT' }, newPatientToken);
      assert.equal(lateReject.status, 400);

      // Doctor sees zero records/prescriptions/medications because only 'allergies' was approved
      const narrowChart = await jsonReq(baseUrl, `/api/doctors/patients/${newPatientId}`, {}, doctorToken);
      assert.equal(narrowChart.status, 200);
      assert.equal(narrowChart.body.records.length, 0);
      assert.equal(narrowChart.body.prescriptions.length, 0);
      assert.equal(narrowChart.body.medications.length, 0);

      // Doctor cannot write a 'lab_report' (maps to 'reports') when only 'allergies' was consented
      const unconsentedWrite = await jsonReq(
        baseUrl,
        '/api/records',
        {
          method: 'POST',
          body: JSON.stringify({
            patientId: newPatientId,
            title: 'Unauthorized Lab Upload',
            category: 'lab_report',
            description: 'Should be rejected due to category scope.',
          }),
        },
        doctorToken
      );
      assert.equal(unconsentedWrite.status, 403);

      // Backdate consent expiresAt in DB -> doctor access immediately fails (403) and status becomes 'expired'
      await db.consents.updateById(narrowId, {
        expiresAt: new Date(Date.now() - 60000).toISOString(),
      });
      const expiredChart = await jsonReq(baseUrl, `/api/doctors/patients/${newPatientId}`, {}, doctorToken);
      assert.equal(expiredChart.status, 403);
      const expiredConsent = await db.consents.findById(narrowId);
      assert.equal(expiredConsent?.status, 'expired');
    });

    await test('17. Logout invalidates JWT token immediately (401)', async () => {
      const logoutRes = await jsonReq(baseUrl, '/api/auth/logout', { method: 'POST' }, newPatientToken);
      assert.equal(logoutRes.status, 200);

      const retry = await jsonReq(baseUrl, '/api/auth/me', {}, newPatientToken);
      assert.equal(retry.status, 401);
    });

    console.log(`\nAll ${passed} integration tests passed!\n`);
  } finally {
    server.close();
    // Reseed clean synthetic demo data after QA run
    await seedSyntheticDemoData(true);
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
