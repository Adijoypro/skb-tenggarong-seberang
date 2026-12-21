import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { ppdbCreateSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  try {
    const body = await request.json();
    const parsed = ppdbCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Data pendaftar tidak valid.', 400);
    }
    const created = await getDb().createPpdb(parsed.data, { allowClosed: true });
    return jsonResponse({ ok: true, registration: created }, 201);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal menambah pendaftar.', 400);
  }
};
