import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse } from '@/lib/http';
import { notifyNewPpdb } from '@/lib/notify';
import { checkPublicRateLimit, getClientIp, isHoneypotTriggered } from '@/lib/security';
import { resolveSiteOrigin } from '@/lib/utils';
import { ppdbCreateSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request, url, site, clientAddress }) => {
  try {
    const ip = getClientIp(request, clientAddress);
    const limit = checkPublicRateLimit('ppdb', ip, 8, 10 * 60 * 1000);
    if (!limit.allowed) {
      return errorResponse(
        `Terlalu banyak percobaan pendaftaran dari jaringan Anda. Coba lagi dalam ${limit.retryAfterSec} detik.`,
        429,
      );
    }

    const db = getDb();
    const settings = await db.getSettings();
    if (!settings.ppdbOpen) {
      return errorResponse('Pendaftaran PPDB saat ini sedang ditutup. Silakan hubungi admin SKB.', 403);
    }

    const body = await request.json();
    if (isHoneypotTriggered(body)) {
      return errorResponse('Permintaan otomatis tidak dapat diproses.', 400);
    }

    const parsed = ppdbCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues[0]?.message || 'Mohon periksa kembali isian formulir pendaftaran.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const created = await db.createPpdb(parsed.data);

    // Kirim notifikasi Telegram ke admin secara non-blocking
    const origin = resolveSiteOrigin(request, url, site);
    await notifyNewPpdb(settings, created, origin);

    return jsonResponse({ ok: true, registration: created }, 201);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menyimpan pendaftaran PPDB.';
    const status = /sudah terdaftar|sudah penuh|sedang ditutup/i.test(msg) ? 409 : 400;
    return errorResponse(msg, status);
  }
};
