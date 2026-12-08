/**
 * Deterministic expense split functions using integer minor units (paise).
 */

/**
 * Divide totalMinor equally among participantIds in stable member order.
 * Remainder paise (0..n-1) are assigned 1 paisa each to the first participants in order.
 */
export function splitEqual(totalMinor: number, participantIds: string[]): Record<string, number> {
  if (!Number.isInteger(totalMinor) || totalMinor < 0) {
    throw new Error('Total amount must be a non-negative integer in minor units.');
  }
  const n = participantIds.length;
  if (n === 0) {
    throw new Error('Select at least one participant.');
  }
  const unique = Array.from(new Set(participantIds));
  if (unique.length !== n) {
    throw new Error('Participant IDs must be unique.');
  }

  const base = Math.floor(totalMinor / n);
  const remainder = totalMinor - base * n;

  const result: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    result[participantIds[i]] = base + (i < remainder ? 1 : 0);
  }
  return result;
}

export interface ExactValidationResult {
  valid: boolean;
  sum: number;
  diff: number; // totalMinor - sum; >0 means left to assign, <0 means over total
}

/**
 * Validate manual exact shares against the expense total.
 */
export function validateExactShares(
  totalMinor: number,
  shares: Record<string, number>
): ExactValidationResult {
  const values = Object.values(shares);
  const sum = values.reduce((acc, v) => acc + (Number.isInteger(v) && v >= 0 ? v : 0), 0);
  const hasNegative = values.some((v) => !Number.isInteger(v) || v < 0);
  return {
    valid: !hasNegative && totalMinor > 0 && sum === totalMinor && values.length > 0,
    sum,
    diff: totalMinor - sum,
  };
}
