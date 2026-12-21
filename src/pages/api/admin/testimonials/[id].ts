import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { testimonialUpsertSchema } from '@/lib/validators';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID testimoni diperlukan.', 400);

  try {
    const body = await request.json();
    const parsed = testimonialUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Perubahan testimoni tidak valid.', 400);
    }
    const updated = await getDb().updateTestimonial(id, parsed.data);
    if (!updated) return errorResponse('Testimoni tidak ditemukan.', 404);
    return jsonResponse({ ok: true, testimonial: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal memperbarui testimoni.', 400);
  }
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID testimoni diperlukan.', 400);

  const deleted = await getDb().deleteTestimonial(id);
  if (!deleted) return errorResponse('Testimoni tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
