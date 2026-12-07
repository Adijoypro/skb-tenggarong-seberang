import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { calendarUpsertSchema } from '@/lib/validators';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID agenda diperlukan.', 400);

  try {
    const body = await request.json();
    const parsed = calendarUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Perubahan agenda tidak valid.', 400);
    }
    const updated = await getDb().updateCalendarEvent(id, parsed.data);
    if (!updated) return errorResponse('Agenda tidak ditemukan.', 404);
    return jsonResponse({ ok: true, event: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal memperbarui agenda.', 400);
  }
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID agenda diperlukan.', 400);

  const deleted = await getDb().deleteCalendarEvent(id);
  if (!deleted) return errorResponse('Agenda tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
