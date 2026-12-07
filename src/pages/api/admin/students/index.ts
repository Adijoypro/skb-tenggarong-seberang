import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { studentUpsertSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  try {
    const body = await request.json();
    const parsed = studentUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Data siswa tidak valid.', 400);
    }
    const created = await getDb().createStudent(parsed.data);
    return jsonResponse({ ok: true, student: created }, 201);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal menambahkan siswa.', 400);
  }
};
