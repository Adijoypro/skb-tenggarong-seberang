import type { APIRoute } from 'astro';
import { clearAdminSessionCookie } from '@/lib/auth';
import { jsonResponse } from '@/lib/http';

export const POST: APIRoute = async ({ cookies }) => {
  clearAdminSessionCookie(cookies);
  return jsonResponse({ ok: true });
};
