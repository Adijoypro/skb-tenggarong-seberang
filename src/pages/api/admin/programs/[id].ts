import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { programUpsertSchema } from '@/lib/validators';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID program diperlukan.', 400);

  try {
    const body = await request.json();
    const parsed = programUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Perubahan program tidak valid.', 400);
    }
    const updated = await getDb().updateProgram(id, parsed.data);
    if (!updated) return errorResponse('Program tidak ditemukan.', 404);
    return jsonResponse({ ok: true, program: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal memperbarui program.', 400);
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID program diperlukan.', 400);

  const deleted = await getDb().deleteProgram(id);
  if (!deleted) return errorResponse('Program tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
