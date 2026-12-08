/**
 * Deterministic balance calculation, greedy settlement, and trip closure analytics.
 * No LLM or random logic is used in any financial calculation.
 */

export interface ExpenseRecord {
  id: string;
  amountMinor: number;
  category: string;
  date: Date;
  payerId: string;
  deletedAt: Date | null;
  shares: Array<{
    userId: string;
    amountMinor: number;
  }>;
}

export interface MemberBalance {
  userId: string;
  paidMinor: number;
  consumedMinor: number;
  netMinor: number; // paid - consumed (+ owed, - owes)
}

export interface SettlementTransfer {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
}

export interface CategorySummary {
  category: string;
  amountMinor: number;
  percent: number;
}

export interface DaySpending {
  dateIso: string;
  label: string;
  amountMinor: number;
}

/**
 * Compute per-member paid, consumed, and net balances from persisted expense shares.
 * Soft-deleted expenses (deletedAt != null) are excluded.
 */
export function computeBalances(
  expenses: ExpenseRecord[],
  memberIds: string[]
): MemberBalance[] {
  const paid = new Map<string, number>();
  const consumed = new Map<string, number>();

  for (const id of memberIds) {
    paid.set(id, 0);
    consumed.set(id, 0);
  }

  for (const exp of expenses) {
    if (exp.deletedAt !== null) continue;
    paid.set(exp.payerId, (paid.get(exp.payerId) ?? 0) + exp.amountMinor);
    for (const share of exp.shares) {
      consumed.set(share.userId, (consumed.get(share.userId) ?? 0) + share.amountMinor);
    }
  }

  // Ensure any historical payer/participant who is in expenses is included even if list differs
  const allIds = Array.from(new Set([...memberIds, ...paid.keys(), ...consumed.keys()]));

  return allIds.map((userId) => {
    const p = paid.get(userId) ?? 0;
    const c = consumed.get(userId) ?? 0;
    return {
      userId,
      paidMinor: p,
      consumedMinor: c,
      netMinor: p - c,
    };
  });
}

/**
 * Deterministic greedy settlement:
 * Repeatedly matches the largest debtor with the largest creditor.
 * Ties are broken deterministically by userId ascending.
 * Removes circular debts and keeps transfers low; does not guarantee mathematical minimum.
 */
export function computeSettlement(balances: MemberBalance[]): SettlementTransfer[] {
  const creditors = balances
    .filter((b) => b.netMinor > 0)
    .map((b) => ({ id: b.userId, amount: b.netMinor }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  const debtors = balances
    .filter((b) => b.netMinor < 0)
    .map((b) => ({ id: b.userId, amount: -b.netMinor }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < creditors.length && j < debtors.length) {
    const transferMinor = Math.min(creditors[i].amount, debtors[j].amount);
    if (transferMinor > 0) {
      transfers.push({
        fromUserId: debtors[j].id,
        toUserId: creditors[i].id,
        amountMinor: transferMinor,
      });
    }
    creditors[i].amount -= transferMinor;
    debtors[j].amount -= transferMinor;
    if (creditors[i].amount === 0) i++;
    if (debtors[j].amount === 0) j++;
  }

  return transfers;
}

export const EXPENSE_CATEGORIES = [
  'Stay',
  'Food',
  'Transport',
  'Activities',
  'Shopping',
  'Other',
] as const;

/**
 * Compute category breakdown and day-wise spending for trip closure analytics.
 */
export function computeAnalytics(
  expenses: ExpenseRecord[],
  tripStart: Date | null,
  tripEnd: Date | null
): {
  totalMinor: number;
  expenseCount: number;
  categories: CategorySummary[];
  days: DaySpending[];
} {
  const live = expenses.filter((e) => e.deletedAt === null);
  const totalMinor = live.reduce((sum, e) => sum + e.amountMinor, 0);

  const catTotals = new Map<string, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    catTotals.set(cat, 0);
  }
  for (const e of live) {
    catTotals.set(e.category, (catTotals.get(e.category) ?? 0) + e.amountMinor);
  }

  const categories: CategorySummary[] = EXPENSE_CATEGORIES.map((category) => {
    const amountMinor = catTotals.get(category) ?? 0;
    return {
      category,
      amountMinor,
      percent: totalMinor > 0 ? Math.round((amountMinor / totalMinor) * 100) : 0,
    };
  }).filter((c) => c.amountMinor > 0);

  const days: DaySpending[] = [];
  if (tripStart && tripEnd) {
    const startUtc = Date.UTC(tripStart.getUTCFullYear(), tripStart.getUTCMonth(), tripStart.getUTCDate());
    const endUtc = Date.UTC(tripEnd.getUTCFullYear(), tripEnd.getUTCMonth(), tripEnd.getUTCDate());
    const count = Math.min(31, Math.max(1, Math.round((endUtc - startUtc) / 86400000) + 1));
    for (let d = 0; d < count; d++) {
      const dt = new Date(startUtc + d * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
      const amountMinor = live
        .filter((e) => e.date.toISOString().slice(0, 10) === iso)
        .reduce((sum, e) => sum + e.amountMinor, 0);
      days.push({ dateIso: iso, label, amountMinor });
    }
  } else {
    const byDate = new Map<string, number>();
    for (const e of live) {
      const iso = e.date.toISOString().slice(0, 10);
      byDate.set(iso, (byDate.get(iso) ?? 0) + e.amountMinor);
    }
    for (const [iso, amountMinor] of Array.from(byDate.entries()).sort()) {
      const dt = new Date(`${iso}T00:00:00Z`);
      days.push({
        dateIso: iso,
        label: dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }),
        amountMinor,
      });
    }
  }

  return {
    totalMinor,
    expenseCount: live.length,
    categories,
    days,
  };
}
