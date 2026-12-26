/**
 * Lightweight anti-spam helpers for public API endpoints:
 * - Sliding-window per-IP rate limiting (memory-bounded)
 * - Invisible honeypot field check for automated spam bots
 */

const buckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(request: Request, fallbackAddress?: string): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return fallbackAddress || 'unknown';
}

export function checkPublicRateLimit(
  scope: string,
  ip: string,
  maxHits: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  // Prevent unbounded growth across long-lived warm instances
  if (buckets.size > 2000) {
    for (const [k, v] of buckets.entries()) {
      if (v.resetAt <= now) buckets.delete(k);
    }
  }

  const key = `${scope}:${ip}`;
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= maxHits) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function isHoneypotTriggered(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const val = (body as Record<string, unknown>).website;
  return typeof val === 'string' && val.trim().length > 0;
}
