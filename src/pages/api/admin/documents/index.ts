import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { documentUpsertSchema } from '@/lib/validators';

export const GET: APIRoute = async ({ cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;
  const documents = await getDb().getDocuments(true);
  return jsonResponse({ documents });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  try {
    const body = await request.json();
    const parsed = documentUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Data dokumen tidak valid.', 400);
    }
    const created = await getDb().createDocument(parsed.data);
    return jsonResponse({ ok: true, document: created }, 201);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal menyimpan dokumen.', 400);
  }
};
