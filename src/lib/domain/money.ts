/**
 * Integer minor-unit (paise/cents) money utilities.
 * All financial arithmetic uses safe integers; floats are only used at the edge for parsing/display.
 */

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string; locale: string }> = {
  INR: { symbol: '₹', label: 'INR ₹', locale: 'en-IN' },
  USD: { symbol: '$', label: 'USD $', locale: 'en-US' },
  EUR: { symbol: '€', label: 'EUR €', locale: 'en-IE' },
  GBP: { symbol: '£', label: 'GBP £', locale: 'en-GB' },
};

/**
 * Normalize a currency display string or code (e.g. "INR ₹" -> "INR") to a CurrencyCode.
 */
export function normalizeCurrency(input?: string | null): CurrencyCode {
  if (!input) return 'INR';
  const upper = input.trim().toUpperCase();
  if (upper.startsWith('USD')) return 'USD';
  if (upper.startsWith('EUR')) return 'EUR';
  if (upper.startsWith('GBP')) return 'GBP';
  return 'INR';
}

/**
 * Parse a decimal currency string (e.g. "100", "12,600.50") into integer minor units (paise/cents).
 * Returns 0 for empty or invalid non-positive inputs.
 */
export function parseToMinor(raw: string | number): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.round(raw * 100);
  }
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.split('.');
  const whole = parseInt(parts[0] || '0', 10);
  if (!Number.isFinite(whole)) return 0;
  const fracRaw = (parts[1] || '').slice(0, 2).padEnd(2, '0');
  const frac = parseInt(fracRaw || '0', 10);
  return whole * 100 + (Number.isFinite(frac) ? frac : 0);
}

/**
 * Format integer minor units into a readable currency string using true minus (−) for negatives.
 */
export function formatMinor(amountMinor: number, currency: CurrencyCode = 'INR'): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.INR;
  const abs = Math.abs(Math.trunc(amountMinor));
  const hasRemainder = abs % 100 !== 0;
  const major = abs / 100;
  const formatted = major.toLocaleString(meta.locale, {
    minimumFractionDigits: hasRemainder ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${amountMinor < 0 ? '−' : ''}${meta.symbol}${formatted}`;
}

/**
 * Format a net balance with an explicit '+' prefix for positive balances.
 */
export function formatNetMinor(amountMinor: number, currency: CurrencyCode = 'INR'): string {
  if (amountMinor === 0) return formatMinor(0, currency);
  return amountMinor > 0 ? `+${formatMinor(amountMinor, currency)}` : formatMinor(amountMinor, currency);
}

/**
 * Format a date range using an en dash with spaces ("14 – 19 Feb 2027").
 */
export function formatDateRange(start?: Date | string | null, end?: Date | string | null): string {
  if (!start || !end) return 'Dates to decide';
  const s = typeof start === 'string' ? new Date(start) : start;
  const e = typeof end === 'string' ? new Date(end) : end;
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 'Dates to decide';

  const sameMonth = s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear();
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  const sDay = s.getUTCDate();
  const eDay = e.getUTCDate();
  const sMonth = s.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const eMonth = e.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const eYear = e.getUTCFullYear();

  if (sameMonth) {
    return `${sDay} – ${eDay} ${eMonth} ${eYear}`;
  }
  if (sameYear) {
    return `${sDay} ${sMonth} – ${eDay} ${eMonth} ${eYear}`;
  }
  return `${sDay} ${sMonth} ${s.getUTCFullYear()} – ${eDay} ${eMonth} ${eYear}`;
}
