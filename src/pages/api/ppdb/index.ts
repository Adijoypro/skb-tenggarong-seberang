import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse } from '@/lib/http';
import { ppdbCreateSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request }) => {
  try {
    const db = getDb();
    const settings = await db.getSettings();
    if (!settings.ppdbOpen) {
      return errorResponse('Pendaftaran PPDB saat ini sedang ditutup. Silakan hubungi admin SKB.', 403);
    }

    const body = await request.json();
    const parsed = ppdbCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues[0]?.message || 'Mohon periksa kembali isian formulir pendaftaran.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const created = await db.createPpdb(parsed.data);
    return jsonResponse({ ok: true, registration: created }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menyimpan pendaftaran PPDB.';
    const status = /sudah terdaftar|sudah penuh|sedang ditutup/i.test(msg) ? 409 : 400;
    return errorResponse(msg, status);
  }
};
