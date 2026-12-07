import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import type { MessageStatus } from '@/lib/types';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID pesan diperlukan.', 400);

  const body = (await request.json().catch(() => ({}))) as { status?: MessageStatus };
  if (!body.status || !['unread', 'read', 'replied'].includes(body.status)) {
    return errorResponse('Status pesan tidak valid.', 400);
  }

  const updated = await getDb().updateMessageStatus(id, body.status);
  if (!updated) return errorResponse('Pesan tidak ditemukan.', 404);
  return jsonResponse({ ok: true, message: updated });
};

export const DELETE: APIRoute = async ({ params, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID pesan diperlukan.', 400);

  const deleted = await getDb().deleteMessage(id);
  if (!deleted) return errorResponse('Pesan tidak ditemukan.', 404);
  return jsonResponse({ ok: true });
};
