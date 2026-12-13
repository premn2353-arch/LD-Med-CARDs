import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { db } from '../config/database.ts';
import type { User, UserRole } from '../types/domain.ts';

const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.JWT_SECRET?.trim() || FALLBACK_SECRET;
}

const revokedTokenIds = new Set<string>();

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
  jti: string;
}

export interface AuthenticatedRequest extends Request {
  user?: User;
  tokenJti?: string;
}

export function signAuthToken(user: User): string {
  const jti = crypto.randomUUID();
  const payload: AuthTokenPayload = {
    sub: user.id,
    role: user.role,
    email: user.email,
    jti,
  };
  const expiresIn = (process.env.JWT_EXPIRES_IN || '24h') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function revokeTokenJti(jti: string) {
  revokedTokenIds.add(jti);
}

export async function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
    if (revokedTokenIds.has(decoded.jti)) {
      res.status(401).json({ error: 'Session has been signed out. Please log in again.' });
      return;
    }

    const user = await db.users.findById(decoded.sub);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    req.user = user;
    req.tokenJti = decoded.jti;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}.` });
      return;
    }
    next();
  };
}

export function sanitizeUser(user: User) {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}
