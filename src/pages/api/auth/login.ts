import type { APIRoute } from 'astro';
import {
  authenticateAdmin,
  checkLoginThrottle,
  clearLoginFailures,
  recordLoginFailure,
  setAdminSessionCookie,
} from '@/lib/auth';
import { errorResponse, jsonResponse } from '@/lib/http';
import { loginSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
  const clientKey = clientAddress || 'local';
  const throttle = checkLoginThrottle(clientKey);
  if (!throttle.allowed) {
    return errorResponse(
      `Terlalu banyak percobaan login. Silakan coba lagi dalam ${throttle.retryAfterSec} detik.`,
      429,
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Input login tidak valid.', 400);
    }

    const session = await authenticateAdmin(parsed.data.email, parsed.data.password);
    if (!session) {
      recordLoginFailure(clientKey);
      return errorResponse('Email/username atau password tidak sesuai.', 401);
    }

    clearLoginFailures(clientKey);
    setAdminSessionCookie(cookies, session);
    return jsonResponse({ ok: true, user: session });
  } catch {
    return errorResponse('Gagal memproses permintaan login.', 400);
  }
};
