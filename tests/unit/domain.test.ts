import { describe, expect, it } from 'vitest';
import {
  splitEqual,
  validateExactShares,
  evaluateMemberEligibility,
  computeBalances,
  computeSettlement,
  computeAnalytics,
  computeRebuiltLegs,
  formatMinor,
  formatNetMinor,
  parseToMinor,
  normalizeCurrency,
} from '@/lib/domain';
import { getCorridorStopSuggestions, parseNaturalExpense } from '@/lib/adapters/ai';
import { getCuratedDestinationPhoto, CURATED_PHOTOS } from '@/lib/adapters/images';

describe('money utilities', () => {
  it('parses decimal rupees to integer paise without floating drift', () => {
    expect(parseToMinor('100')).toBe(10000);
    expect(parseToMinor('12,600.50')).toBe(1260050);
    expect(parseToMinor('19.99')).toBe(1999);
    expect(parseToMinor('')).toBe(0);
    expect(normalizeCurrency('USD $')).toBe('USD');
  });

  it('formats Indian grouping and true minus sign', () => {
    expect(formatMinor(1260000, 'INR')).toBe('₹12,600');
    expect(formatMinor(-170000, 'INR')).toBe('−₹1,700');
    expect(formatNetMinor(490000, 'INR')).toBe('+₹4,900');
    expect(formatNetMinor(0, 'INR')).toBe('₹0');
  });
});

describe('equal & exact split', () => {
  it('splits ₹100 three ways into 3334, 3333, 3333 paise deterministically', () => {
    const shares = splitEqual(10000, ['aman', 'riya', 'karan']);
    expect(shares).toEqual({ aman: 3334, riya: 3333, karan: 3333 });
    expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it('handles exact split validation (matching, under, over)', () => {
    expect(validateExactShares(10000, { aman: 6000, riya: 4000 })).toEqual({
      valid: true,
      sum: 10000,
      diff: 0,
    });
    expect(validateExactShares(10000, { aman: 6000, riya: 3000 })).toEqual({
      valid: false,
      sum: 9000,
      diff: 1000,
    });
    expect(validateExactShares(10000, { aman: 6000, riya: 5000 })).toEqual({
      valid: false,
      sum: 11000,
      diff: -1000,
    });
  });
});

describe('member eligibility', () => {
  const neha = {
    userId: 'neha',
    name: 'Neha Kapoor',
    joinedAt: new Date('2027-02-17T08:30:00Z'),
    leftAt: null,
  };
  const karanLeft = {
    userId: 'karan',
    name: 'Karan Mehta',
    joinedAt: new Date('2027-01-03T09:15:00Z'),
    leftAt: new Date('2027-02-18T00:00:00Z'),
  };

  it('excludes late joiner before join time but allows admin override', () => {
    const decision = evaluateMemberEligibility(neha, new Date('2027-02-15T20:00:00Z'));
    expect(decision.eligible).toBe(false);
    expect(decision.reason).toBe('joined_after');
    expect(decision.canAdminOverride).toBe(true);
  });

  it('includes late joiner on or after join time', () => {
    const decision = evaluateMemberEligibility(neha, new Date('2027-02-17T14:00:00Z'));
    expect(decision.eligible).toBe(true);
  });

  it('excludes early leaver on or after leave time without admin override', () => {
    const onLeaveDay = evaluateMemberEligibility(karanLeft, new Date('2027-02-18T12:00:00Z'));
    expect(onLeaveDay.eligible).toBe(false);
    expect(onLeaveDay.reason).toBe('left_before');
    expect(onLeaveDay.canAdminOverride).toBe(false);

    const beforeLeave = evaluateMemberEligibility(karanLeft, new Date('2027-02-17T12:00:00Z'));
    expect(beforeLeave.eligible).toBe(true);
  });
});

describe('PRD worked example: Rajasthan, Slowly', () => {
  const memberIds = ['aman', 'riya', 'karan', 'neha'];
  const expenses = [
    {
      id: 'e1',
      amountMinor: 900000,
      category: 'Stay',
      date: new Date('2027-02-14T12:00:00Z'),
      payerId: 'aman',
      deletedAt: null,
      shares: [
        { userId: 'aman', amountMinor: 300000 },
        { userId: 'riya', amountMinor: 300000 },
        { userId: 'karan', amountMinor: 300000 },
      ],
    },
    {
      id: 'e2',
      amountMinor: 240000,
      category: 'Food',
      date: new Date('2027-02-15T20:00:00Z'),
      payerId: 'riya',
      deletedAt: null,
      shares: [
        { userId: 'aman', amountMinor: 80000 },
        { userId: 'riya', amountMinor: 80000 },
        { userId: 'karan', amountMinor: 80000 },
      ],
    },
    {
      id: 'e3',
      amountMinor: 120000,
      category: 'Transport',
      date: new Date('2027-02-17T14:00:00Z'),
      payerId: 'karan',
      deletedAt: null,
      shares: [
        { userId: 'aman', amountMinor: 30000 },
        { userId: 'riya', amountMinor: 30000 },
        { userId: 'karan', amountMinor: 30000 },
        { userId: 'neha', amountMinor: 30000 },
      ],
    },
    {
      id: 'e_deleted',
      amountMinor: 500000,
      category: 'Other',
      date: new Date('2027-02-16T12:00:00Z'),
      payerId: 'neha',
      deletedAt: new Date('2027-02-16T13:00:00Z'),
      shares: [{ userId: 'aman', amountMinor: 500000 }],
    },
  ];

  it('computes exact balances with sum(net) === 0 and ignores soft-deleted expenses', () => {
    const balances = computeBalances(expenses, memberIds);
    expect(balances).toEqual([
      { userId: 'aman', paidMinor: 900000, consumedMinor: 410000, netMinor: 490000 },
      { userId: 'riya', paidMinor: 240000, consumedMinor: 410000, netMinor: -170000 },
      { userId: 'karan', paidMinor: 120000, consumedMinor: 410000, netMinor: -290000 },
      { userId: 'neha', paidMinor: 0, consumedMinor: 30000, netMinor: -30000 },
    ]);
    const netSum = balances.reduce((s, b) => s + b.netMinor, 0);
    expect(netSum).toBe(0);
  });

  it('produces deterministic greedy settlement transfers', () => {
    const balances = computeBalances(expenses, memberIds);
    const transfers = computeSettlement(balances);
    expect(transfers).toEqual([
      { fromUserId: 'karan', toUserId: 'aman', amountMinor: 290000 },
      { fromUserId: 'riya', toUserId: 'aman', amountMinor: 170000 },
      { fromUserId: 'neha', toUserId: 'aman', amountMinor: 30000 },
    ]);
  });

  it('computes total, category, and day-wise analytics', () => {
    const analytics = computeAnalytics(
      expenses,
      new Date('2027-02-14T00:00:00Z'),
      new Date('2027-02-19T00:00:00Z')
    );
    expect(analytics.totalMinor).toBe(1260000);
    expect(analytics.expenseCount).toBe(3);
    expect(analytics.days).toHaveLength(6);
    expect(analytics.days[0].amountMinor).toBe(900000);
    expect(analytics.days[1].amountMinor).toBe(240000);
    expect(analytics.days[3].amountMinor).toBe(120000);
  });
});

describe('itinerary leg reconciliation', () => {
  it('preserves unchanged legs and flags newly formed legs as null mode', () => {
    const existing = [
      { fromStopId: 'del', toStopId: 'jai', mode: 'train' },
      { fromStopId: 'jai', toStopId: 'pus', mode: 'cab' },
      { fromStopId: 'pus', toStopId: 'udr', mode: 'bus' },
    ];
    const rebuilt = computeRebuiltLegs(['del', 'jai', 'ajm', 'pus', 'udr'], existing);
    expect(rebuilt).toEqual([
      { fromStopId: 'del', toStopId: 'jai', mode: 'train' },
      { fromStopId: 'jai', toStopId: 'ajm', mode: null },
      { fromStopId: 'ajm', toStopId: 'pus', mode: null },
      { fromStopId: 'pus', toStopId: 'udr', mode: 'bus' },
    ]);
  });
});

describe('route suggestions, photos, and AI expense fallback', () => {
  it('suggests corridor-relevant stops and excludes origin/destination', () => {
    const mumbaiGoa = getCorridorStopSuggestions('Mumbai', 'Goa');
    expect(mumbaiGoa).toContain('Pune');
    expect(mumbaiGoa).not.toContain('Mumbai');
    expect(mumbaiGoa).not.toContain('Goa');
    expect(mumbaiGoa).not.toContain('Ajmer');

    const kerala = getCorridorStopSuggestions('Kochi', 'Alleppey');
    expect(kerala).toContain('Munnar');
  });

  it('matches destination photos dynamically with roadtrip fallback', () => {
    expect(getCuratedDestinationPhoto('Goa')).toBe(CURATED_PHOTOS.goa);
    expect(getCuratedDestinationPhoto('Manali')).toBe(CURATED_PHOTOS.manali);
    expect(getCuratedDestinationPhoto('Unknown Village')).toBe(CURATED_PHOTOS.roadtrip);
  });

  it('deterministically parses natural-language expenses when no API key is set', async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const parsed = await parseNaturalExpense(
      'Riya paid 2400 for dinner in Jaipur with Aman and Karan',
      ['Aman', 'Riya', 'Karan', 'Neha']
    );
    if (prev) process.env.GEMINI_API_KEY = prev;

    expect(parsed.amount).toBe('2400');
    expect(parsed.category).toBe('Food');
    expect(parsed.payerFirstName).toBe('Riya');
    expect(parsed.participantFirstNames).toEqual(['Aman', 'Riya', 'Karan']);
  });
});
