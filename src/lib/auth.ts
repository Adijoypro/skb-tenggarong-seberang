import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';
import { getSupabaseAnon, isSupabaseConfigured } from './db/supabase';

export const SESSION_COOKIE = 'skb_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export interface AdminSession {
  email: string;
  name: string;
  role: 'superadmin' | 'operator';
  exp: number;
}

function getSessionSecret(): string {
  return (
    import.meta.env.AUTH_SESSION_SECRET ||
    process.env.AUTH_SESSION_SECRET ||
    'skb-local-dev-secret-change-me-before-production-2026'
  );
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', getSessionSecret()).update(payloadB64).digest('base64url');
}

export function createSessionToken(session: Omit<AdminSession, 'exp'>): string {
  const full: AdminSession = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(full), 'utf-8').toString('base64url');
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token?: string): AdminSession | null {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, signature] = token.split('.');
  if (!payloadB64 || !signature) return null;

  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as AdminSession;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function getAdminSession(cookies: AstroCookies): AdminSession | null {
  const token = cookies.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function setAdminSessionCookie(cookies: AstroCookies, session: Omit<AdminSession, 'exp'>) {
  const token = createSessionToken(session);
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: import.meta.env.PROD,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(cookies: AstroCookies) {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

// In-memory brute-force throttle per client key
const attemptMap = new Map<string, { count: number; lockUntil: number }>();

export function checkLoginThrottle(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  const record = attemptMap.get(clientKey);
  if (!record) return { allowed: true };
  if (record.lockUntil > Date.now()) {
    return { allowed: false, retryAfterSec: Math.ceil((record.lockUntil - Date.now()) / 1000) };
  }
  if (record.count >= 5) {
    attemptMap.delete(clientKey);
  }
  return { allowed: true };
}

export function recordLoginFailure(clientKey: string) {
  const current = attemptMap.get(clientKey) ?? { count: 0, lockUntil: 0 };
  current.count += 1;
  if (current.count >= 5) {
    current.lockUntil = Date.now() + 60_000;
  }
  attemptMap.set(clientKey, current);
}

export function clearLoginFailures(clientKey: string) {
  attemptMap.delete(clientKey);
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function authenticateAdmin(
  emailInput: string,
  passwordInput: string,
): Promise<Omit<AdminSession, 'exp'> | null> {
  if (isSupabaseConfigured()) {
    const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
    if (anonKey) {
      const sb = getSupabaseAnon();
      const { data, error } = await sb.auth.signInWithPassword({
        email: emailInput,
        password: passwordInput,
      });
      if (!error && data.user?.email) {
        return {
          email: data.user.email,
          name: (data.user.user_metadata?.full_name as string) || 'Admin SKB',
          role: 'superadmin',
        };
      }
      return null;
    }
  }

  // Local / env-backed secure check
  const defaultEmail =
    import.meta.env.ADMIN_DEFAULT_EMAIL ||
    process.env.ADMIN_DEFAULT_EMAIL ||
    'admin@skbtenggarongseberang.sch.id';
  const defaultPass =
    import.meta.env.ADMIN_DEFAULT_PASSWORD || process.env.ADMIN_DEFAULT_PASSWORD || 'SkbAdmin#2026';

  const normalizedInput = emailInput.trim().toLowerCase();
  const matchesEmail =
    safeEqualString(normalizedInput, defaultEmail.toLowerCase()) ||
    safeEqualString(normalizedInput, 'admin');
  const matchesPassword = safeEqualString(passwordInput, defaultPass);

  if (matchesEmail && matchesPassword) {
    return {
      email: defaultEmail,
      name: 'Administrator SKB',
      role: 'superadmin',
    };
  }
  return null;
}
