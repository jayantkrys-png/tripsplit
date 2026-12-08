import { HttpError } from './permissions';

interface Bucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, Bucket>();

/**
 * Extract a client identifier from request headers for rate limiting.
 */
export function getClientKey(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') ?? 'local';
}

/**
 * In-memory fixed-window rate limiter. Throws HTTP 429 when limit is exceeded.
 */
export function assertRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): void {
  const now = Date.now();
  const existing = store.get(bucketKey);

  // Periodically prune expired buckets to keep memory bounded
  if (store.size > 500) {
    for (const [k, v] of store.entries()) {
      if (v.resetAt <= now) store.delete(k);
    }
  }

  if (!existing || existing.resetAt <= now) {
    store.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= maxRequests) {
    throw new HttpError(
      429,
      'Too many requests. Please wait a moment and try again.',
      'RATE_LIMITED'
    );
  }

  existing.count += 1;
}

export function clearRateLimitStore(): void {
  store.clear();
}
