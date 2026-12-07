import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { faqUpsertSchema } from '@/lib/validators';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID FAQ diperlukan.', 400);

  try {
    const body = await request.json();
    const parsed = faqUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Perubahan FAQ tidak valid.', 400);
    }
    const updated = await getDb().updateFaq(id, parsed.data);
    if (!updated) return errorResponse('FAQ tidak ditemukan.', 404);
    return jsonResponse({ ok: true, faq: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal memperbarui FAQ.', 400);
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID FAQ diperlukan.', 400);

  const deleted = await getDb().deleteFaq(id);
  if (!deleted) return errorResponse('FAQ tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
