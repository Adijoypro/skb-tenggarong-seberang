import type { AstroCookies } from 'astro';
import { getAdminSession, type AdminSession } from './auth';

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export function errorResponse(message: string, status = 400, details?: unknown): Response {
  return jsonResponse({ error: message, ...(details ? { details } : {}) }, status);
}

export function requireAdminApi(
  cookies: AstroCookies,
  request?: Request,
): { session: AdminSession } | { response: Response } {
  if (request && !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return { response: errorResponse('Permintaan lintas origin ditolak.', 403) };
        }
      } catch {
        return { response: errorResponse('Header Origin tidak valid.', 403) };
      }
    }
  }
  const session = getAdminSession(cookies);
  if (!session) {
    return { response: errorResponse('Sesi admin tidak valid atau telah berakhir. Silakan login kembali.', 401) };
  }
  return { session };
}
