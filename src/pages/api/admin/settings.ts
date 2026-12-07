import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { settingsUpdateSchema } from '@/lib/validators';

export const PUT: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies);
  if ('response' in guard) return guard.response;

  try {
    const body = await request.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Pengaturan tidak valid.', 400);
    }
    const updated = await getDb().updateSettings(parsed.data);
    return jsonResponse({ ok: true, settings: updated });
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 400);
  }
};
