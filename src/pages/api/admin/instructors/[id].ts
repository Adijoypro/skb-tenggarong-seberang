import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { instructorUpsertSchema } from '@/lib/validators';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID instruktur diperlukan.', 400);

  try {
    const body = await request.json();
    const parsed = instructorUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Perubahan instruktur tidak valid.', 400);
    }
    const updated = await getDb().updateInstructor(id, parsed.data);
    if (!updated) return errorResponse('Data instruktur tidak ditemukan.', 404);
    return jsonResponse({ ok: true, instructor: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal memperbarui instruktur.', 400);
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID instruktur diperlukan.', 400);

  const deleted = await getDb().deleteInstructor(id);
  if (!deleted) return errorResponse('Instruktur tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
