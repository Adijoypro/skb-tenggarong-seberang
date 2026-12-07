import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';

export const POST: APIRoute = async ({ params, request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  const id = params.id;
  if (!id) return errorResponse('ID pendaftaran diperlukan.', 400);

  try {
    const student = await getDb().promotePpdbToStudent(id);
    return jsonResponse({ ok: true, student }, 201);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : 'Gagal mempromosikan ke siswa aktif.', 400);
  }
};
