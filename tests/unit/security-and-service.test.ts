import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
} from '@/lib/auth';
import { resolveAndValidateExpenseShares } from '@/lib/expense-service';
import { HttpError } from '@/lib/permissions';
import { assertRateLimit, clearRateLimitStore } from '@/lib/rate-limit';

describe('auth crypto security', () => {
  it('hashes and verifies passwords with per-user salts', () => {
    const h1 = hashPassword('tripsplit123');
    const h2 = hashPassword('tripsplit123');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('tripsplit123', h1)).toBe(true);
    expect(verifyPassword('wrongpass', h1)).toBe(false);
    expect(verifyPassword('tripsplit123', null)).toBe(false);
  });

  it('signs and verifies HMAC session tokens and rejects tampering', () => {
    const token = signSessionToken('user_aman');
    expect(verifySessionToken(token)).toBe('user_aman');

    const tampered = token.replace('user_aman', 'user_riya');
    expect(verifySessionToken(tampered)).toBeNull();

    const expired = `user_aman.${Date.now() - 1000}.0000`;
    expect(verifySessionToken(expired)).toBeNull();
  });
});

describe('server-side expense share & permission enforcement', () => {
  const members = [
    {
      userId: 'aman',
      role: 'admin',
      joinedAt: new Date('2027-01-02T10:02:00Z'),
      leftAt: null,
      user: { name: 'Aman Verma' },
    },
    {
      userId: 'riya',
      role: 'member',
      joinedAt: new Date('2027-01-02T18:40:00Z'),
      leftAt: null,
      user: { name: 'Riya Sharma' },
    },
    {
      userId: 'karan',
      role: 'member',
      joinedAt: new Date('2027-01-03T09:15:00Z'),
      leftAt: new Date('2027-02-17T00:00:00Z'),
      user: { name: 'Karan Mehta' },
    },
    {
      userId: 'neha',
      role: 'member',
      joinedAt: new Date('2027-02-17T08:30:00Z'),
      leftAt: null,
      user: { name: 'Neha Kapoor' },
    },
  ];

  it('rejects late joiner without override', () => {
    expect(() =>
      resolveAndValidateExpenseShares({
        members,
        actorRole: 'admin',
        payerId: 'aman',
        expenseDate: new Date('2027-02-15T12:00:00Z'),
        amountMinor: 10000,
        splitType: 'equal',
        participantIds: ['aman', 'riya', 'neha'],
        overrideUserIds: [],
        currency: 'INR',
      })
    ).toThrow(HttpError);
  });

  it('forbids non-admin member from overriding late joiner', () => {
    try {
      resolveAndValidateExpenseShares({
        members,
        actorRole: 'member',
        payerId: 'riya',
        expenseDate: new Date('2027-02-15T12:00:00Z'),
        amountMinor: 10000,
        splitType: 'equal',
        participantIds: ['aman', 'riya', 'neha'],
        overrideUserIds: ['neha'],
        currency: 'INR',
      });
      expect.fail('Expected 403');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpError);
      expect((err as HttpError).status).toBe(403);
    }
  });

  it('allows admin to override late joiner and distributes ₹100 / 3 accurately', () => {
    const res = resolveAndValidateExpenseShares({
      members,
      actorRole: 'admin',
      payerId: 'aman',
      expenseDate: new Date('2027-02-15T12:00:00Z'),
      amountMinor: 10000,
      splitType: 'equal',
      participantIds: ['neha', 'riya', 'aman'],
      overrideUserIds: ['neha'],
      currency: 'INR',
    });

    expect(res.hasAdminOverride).toBe(true);
    expect(res.overrideIds.has('neha')).toBe(true);
    // Stable member order: aman, riya, neha -> aman gets the extra paisa
    expect(res.shareMap).toEqual({
      aman: 3334,
      riya: 3333,
      neha: 3333,
    });
  });

  it('rejects early leaver even if included in overrideUserIds', () => {
    expect(() =>
      resolveAndValidateExpenseShares({
        members,
        actorRole: 'admin',
        payerId: 'aman',
        expenseDate: new Date('2027-02-18T12:00:00Z'),
        amountMinor: 6000,
        splitType: 'equal',
        participantIds: ['aman', 'karan'],
        overrideUserIds: ['karan'],
        currency: 'INR',
      })
    ).toThrow(HttpError);
  });

  it('rejects mismatched exact shares', () => {
    expect(() =>
      resolveAndValidateExpenseShares({
        members,
        actorRole: 'admin',
        payerId: 'aman',
        expenseDate: new Date('2027-02-15T12:00:00Z'),
        amountMinor: 10000,
        splitType: 'exact',
        participantIds: ['aman', 'riya'],
        exactShares: { aman: 6000, riya: 3000 },
        overrideUserIds: [],
        currency: 'INR',
      })
    ).toThrow(HttpError);
  });
});

describe('rate limiter security', () => {
  it('enforces max requests within window and returns HTTP 429 on overflow', () => {
    clearRateLimitStore();
    assertRateLimit('test:ip1', 2, 60_000);
    assertRateLimit('test:ip1', 2, 60_000);
    expect(() => assertRateLimit('test:ip1', 2, 60_000)).toThrow(HttpError);
    try {
      assertRateLimit('test:ip1', 2, 60_000);
    } catch (err) {
      expect((err as HttpError).status).toBe(429);
    }
    clearRateLimitStore();
  });
});
