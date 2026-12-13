import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../config/database.ts';
import {
  authenticate,
  revokeTokenJti,
  sanitizeUser,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { authRateLimiter } from '../middleware/security.ts';
import {
  createAuditLog,
  createNotification,
  generateUniqueMediId,
  isValidEmail,
} from '../services/helpers.ts';
import type { User, UserRole } from '../types/domain.ts';

const router = Router();

async function getRoleProfile(user: User) {
  if (user.role === 'patient') {
    return db.patientProfiles.findOne({ userId: user.id });
  }
  if (user.role === 'doctor') {
    return db.doctorProfiles.findOne({ userId: user.id });
  }
  if (user.role === 'hospital') {
    return db.hospitalProfiles.findOne({ userId: user.id });
  }
  return null;
}

router.post('/register', authRateLimiter, async (req, res) => {
  try {
    const {
      role = 'patient',
      fullName,
      email,
      password,
      phone,
      // Patient fields
      dateOfBirth,
      gender,
      address,
      emergencyContactName,
      emergencyContactPhone,
      emergencyContactRelation,
      bloodGroup,
      // Doctor fields
      qualification,
      specialization,
      registrationNumber,
      hospitalAffiliation,
      // Hospital fields
      hospitalName,
      city,
      emergencyPhone,
      bedCapacity,
    } = req.body as Record<string, any>;

    const allowedRegistrationRoles: UserRole[] = ['patient', 'doctor', 'hospital'];
    if (!allowedRegistrationRoles.includes(role)) {
      res.status(400).json({ error: 'Invalid registration role. Choose patient, doctor, or hospital.' });
      return;
    }

    const displayName = role === 'hospital' ? String(hospitalName || fullName || '').trim() : String(fullName || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!displayName || displayName.length < 2) {
      res.status(400).json({ error: 'Full name or organization name is required (min 2 characters).' });
      return;
    }
    if (!normalizedEmail || !isValidEmail(normalizedEmail)) {
      res.status(400).json({ error: 'A valid email address is required.' });
      return;
    }
    if (!password || String(password).length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = await db.users.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const userId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(String(password), 10);

    const verificationStatus = role === 'patient' ? 'verified' : 'pending';

    const newUser: User = {
      id: userId,
      fullName: displayName,
      email: normalizedEmail,
      passwordHash,
      role,
      phone: phone ? String(phone).trim() : '',
      status: 'active',
      verificationStatus,
      createdAt: now,
      updatedAt: now,
    };

    if (role === 'patient') {
      if (!dateOfBirth) {
        res.status(400).json({ error: 'Date of birth is required for patient registration.' });
        return;
      }
      if (!emergencyContactName || !emergencyContactPhone) {
        res.status(400).json({ error: 'Emergency contact name and phone number are required.' });
        return;
      }

      const mediId = await generateUniqueMediId();
      await db.users.create(newUser);
      const profile = await db.patientProfiles.create({
        id: crypto.randomUUID(),
        userId,
        mediId,
        dateOfBirth: String(dateOfBirth),
        gender: gender ? String(gender) : undefined,
        bloodGroup: bloodGroup ? String(bloodGroup) : undefined,
        address: address ? String(address).trim() : '',
        emergencyContactName: String(emergencyContactName).trim(),
        emergencyContactPhone: String(emergencyContactPhone).trim(),
        emergencyContactRelation: emergencyContactRelation ? String(emergencyContactRelation).trim() : undefined,
        cardIssuedAt: now.slice(0, 10),
        createdAt: now,
        updatedAt: now,
      });

      await createNotification({
        userId,
        type: 'registration',
        title: 'Welcome to LD Med-CARD',
        message: `Your unique Medi-ID ${mediId} has been issued. Configure your Emergency QR card to choose what responders can view.`,
        link: '/patient/medi-id',
      });

      await createAuditLog({
        actorId: userId,
        actorName: displayName,
        actorRole: 'patient',
        action: 'PATIENT_REGISTERED',
        resourceType: 'PatientProfile',
        resourceId: profile.id,
        patientId: userId,
        patientMediId: mediId,
        details: `Registered new patient account and issued unique Medi-ID ${mediId}.`,
        ipAddress: req.ip,
      });

      const token = signAuthToken(newUser);
      res.status(201).json({
        token,
        user: sanitizeUser(newUser),
        profile,
      });
      return;
    }

    if (role === 'doctor') {
      if (!qualification || !specialization || !registrationNumber || !hospitalAffiliation) {
        res.status(400).json({
          error: 'Qualification, specialization, medical registration number, and hospital affiliation are required.',
        });
        return;
      }

      const dupReg = await db.doctorProfiles.findOne({ registrationNumber: String(registrationNumber).trim() });
      if (dupReg) {
        res.status(409).json({ error: 'A doctor with this medical registration number is already registered.' });
        return;
      }

      await db.users.create(newUser);
      const profile = await db.doctorProfiles.create({
        id: crypto.randomUUID(),
        userId,
        qualification: String(qualification).trim(),
        specialization: String(specialization).trim(),
        registrationNumber: String(registrationNumber).trim(),
        hospitalAffiliation: String(hospitalAffiliation).trim(),
        availableSlots: ['09:30 AM', '10:30 AM', '11:30 AM', '02:30 PM', '04:00 PM'],
        verificationStatus: 'pending',
        createdAt: now,
        updatedAt: now,
      });

      await createNotification({
        userId,
        type: 'registration',
        title: 'Doctor Account Created — Pending Verification',
        message: 'Your medical registration details have been submitted for administrator verification.',
        link: '/doctor/profile',
      });

      await createAuditLog({
        actorId: userId,
        actorName: displayName,
        actorRole: 'doctor',
        action: 'DOCTOR_REGISTERED',
        resourceType: 'DoctorProfile',
        resourceId: profile.id,
        details: `Doctor registered (${specialization}, Reg: ${registrationNumber}) — awaiting verification.`,
        ipAddress: req.ip,
      });

      const token = signAuthToken(newUser);
      res.status(201).json({ token, user: sanitizeUser(newUser), profile });
      return;
    }

    // Hospital registration
    if (!registrationNumber || !address || !city) {
      res.status(400).json({
        error: 'Hospital registration number, address, and city are required.',
      });
      return;
    }

    const dupHosp = await db.hospitalProfiles.findOne({ registrationNumber: String(registrationNumber).trim() });
    if (dupHosp) {
      res.status(409).json({ error: 'A hospital with this registration number is already registered.' });
      return;
    }

    await db.users.create(newUser);
    const profile = await db.hospitalProfiles.create({
      id: crypto.randomUUID(),
      userId,
      hospitalName: displayName,
      registrationNumber: String(registrationNumber).trim(),
      address: String(address).trim(),
      city: String(city).trim(),
      phone: phone ? String(phone).trim() : '',
      email: normalizedEmail,
      emergencyPhone: emergencyPhone ? String(emergencyPhone).trim() : undefined,
      bedCapacity: bedCapacity ? Number(bedCapacity) : undefined,
      verificationStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    await createNotification({
      userId,
      type: 'registration',
      title: 'Hospital Registered — Pending Verification',
      message: `${displayName} has been registered and queued for administrator verification.`,
      link: '/hospital/profile',
    });

    await createAuditLog({
      actorId: userId,
      actorName: displayName,
      actorRole: 'hospital',
      action: 'HOSPITAL_REGISTERED',
      resourceType: 'HospitalProfile',
      resourceId: profile.id,
      details: `Hospital registered (${displayName}, ${city}) — awaiting verification.`,
      ipAddress: req.ip,
    });

    const token = signAuthToken(newUser);
    res.status(201).json({ token, user: sanitizeUser(newUser), profile });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Registration failed.' });
  }
});

router.post('/login', authRateLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.users.findOne({ email });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This account has been suspended. Contact the platform administrator.' });
      return;
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const profile = await getRoleProfile(user);
    const token = signAuthToken(user);

    await createAuditLog({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'USER_LOGIN',
      resourceType: 'Session',
      patientId: user.role === 'patient' ? user.id : undefined,
      patientMediId: user.role === 'patient' ? (profile as any)?.mediId : undefined,
      details: `Authenticated sign-in for ${user.role} account (${user.email}).`,
      ipAddress: req.ip,
    });

    await createNotification({
      userId: user.id,
      type: 'security',
      title: 'New Sign-In Detected',
      message: `Your LD Med-CARD account was accessed on ${new Date().toLocaleString()}.`,
    });

    res.json({
      token,
      user: sanitizeUser(user),
      profile,
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Sign-in failed.' });
  }
});

router.post('/logout', authenticate, async (req: AuthenticatedRequest, res) => {
  if (req.tokenJti) {
    revokeTokenJti(req.tokenJti);
  }
  if (req.user) {
    await createAuditLog({
      actorId: req.user.id,
      actorName: req.user.fullName,
      actorRole: req.user.role,
      action: 'USER_LOGOUT',
      resourceType: 'Session',
      details: `User signed out (${req.user.email}).`,
      ipAddress: req.ip,
    });
  }
  res.json({ message: 'Signed out successfully.' });
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const profile = await getRoleProfile(user);
  const unreadNotifications = await db.notifications.count({ userId: user.id, read: false });
  res.json({
    user: sanitizeUser(user),
    profile,
    unreadNotifications,
  });
});

router.put('/change-password', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      res.status(400).json({ error: 'Current password and a new password (min 8 characters) are required.' });
      return;
    }

    const user = req.user!;
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db.users.updateById(user.id, { passwordHash: newHash });

    await createAuditLog({
      actorId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      resourceType: 'User',
      resourceId: user.id,
      details: 'Account password updated by user.',
      ipAddress: req.ip,
    });

    await createNotification({
      userId: user.id,
      type: 'security',
      title: 'Password Updated',
      message: 'Your LD Med-CARD account password was changed successfully.',
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Unable to update password.' });
  }
});

// Password reset request workflow (issues one-time reset token for verification flow)
const resetTokens = new Map<string, { userId: string; expiresAt: number }>();

router.post('/forgot-password', authRateLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const user = await db.users.findOne({ email });
  if (!user) {
    // Avoid user enumeration while remaining clear
    res.json({
      message: 'If an account matches this email, a password reset code has been generated.',
    });
    return;
  }

  const code = crypto.randomBytes(4).toString('hex').toUpperCase();
  resetTokens.set(code, { userId: user.id, expiresAt: Date.now() + 15 * 60 * 1000 });

  await createAuditLog({
    actorId: user.id,
    actorName: user.fullName,
    actorRole: user.role,
    action: 'PASSWORD_RESET_REQUESTED',
    resourceType: 'User',
    resourceId: user.id,
    details: 'Password reset token issued (15 minute validity).',
    ipAddress: req.ip,
  });

  // In local/hackathon mode without SMTP configured, return code in non-production helper field
  res.json({
    message: 'Password reset code generated (valid for 15 minutes).',
    demoResetCode: process.env.NODE_ENV === 'production' ? undefined : code,
  });
});

router.post('/reset-password', authRateLimiter, async (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const newPassword = String(req.body?.newPassword || '');

  if (!code || newPassword.length < 8) {
    res.status(400).json({ error: 'Reset code and a new password (min 8 characters) are required.' });
    return;
  }

  const entry = resetTokens.get(code);
  if (!entry || entry.expiresAt < Date.now()) {
    resetTokens.delete(code);
    res.status(400).json({ error: 'Invalid or expired password reset code.' });
    return;
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  const updated = await db.users.updateById(entry.userId, { passwordHash: newHash });
  resetTokens.delete(code);

  if (updated) {
    await createAuditLog({
      actorId: updated.id,
      actorName: updated.fullName,
      actorRole: updated.role,
      action: 'PASSWORD_RESET_COMPLETED',
      resourceType: 'User',
      resourceId: updated.id,
      details: 'Password reset verified and updated.',
      ipAddress: req.ip,
    });
  }

  res.json({ message: 'Password reset successfully. You can now sign in with your new password.' });
});

export default router;
