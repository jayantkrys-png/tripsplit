import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const COOKIE_NAME = 'tripsplit_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET environment variable must be set (at least 16 chars) in production.');
  }
  return 'tripsplit-local-dev-secret-change-in-production-32chars';
}

/**
 * Hash a plaintext password using scrypt with a 16-byte random salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verify a plaintext password against a stored salt:hash string using constant-time comparison.
 */
export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

/**
 * Create an HMAC-SHA256 signed session token for userId.
 */
export function signSessionToken(userId: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `${userId}.${expiresAt}`;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

/**
 * Verify an HMAC-SHA256 signed session token using constant-time comparison.
 */
export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expStr, sigHex] = parts;
  if (!userId || !expStr || !sigHex) return null;

  const expiresAt = Number(expStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;

  const expectedHex = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${userId}.${expStr}`)
    .digest('hex');

  const sigBuf = Buffer.from(sigHex, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  return userId;
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = signSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  username: string;
  upiId: string | null;
  avatarColor: string;
  defaultCurrency: string;
  travelPref: string;
  motionEnabled: boolean;
  notifPrefs: string;
  openTripsVis: string;
  friendReqPolicy: string;
  isDemo: boolean;
}

/**
 * Resolve the currently authenticated user from the HTTP-only session cookie.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(COOKIE_NAME)?.value;
    const userId = verifySessionToken(raw);
    if (!userId) return null;

    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        upiId: true,
        avatarColor: true,
        defaultCurrency: true,
        travelPref: true,
        motionEnabled: true,
        notifPrefs: true,
        openTripsVis: true,
        friendReqPolicy: true,
        isDemo: true,
      },
    });
    return user ?? null;
  } catch {
    return null;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
