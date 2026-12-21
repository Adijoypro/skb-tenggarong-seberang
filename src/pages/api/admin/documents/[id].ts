import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { documentUpsertSchema } from '@/lib/validators';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID dokumen diperlukan.', 400);

  try {
    const body = await request.json();
    const parsed = documentUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Perubahan dokumen tidak valid.', 400);
    }
    const updated = await getDb().updateDocument(id, parsed.data);
    if (!updated) return errorResponse('Dokumen tidak ditemukan.', 404);
    return jsonResponse({ ok: true, document: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal memperbarui dokumen.', 400);
  }
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID dokumen diperlukan.', 400);

  const deleted = await getDb().deleteDocument(id);
  if (!deleted) return errorResponse('Dokumen tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
