import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse } from '@/lib/http';
import { notifyNewContact } from '@/lib/notify';
import { checkPublicRateLimit, getClientIp, isHoneypotTriggered } from '@/lib/security';
import { resolveSiteOrigin } from '@/lib/utils';
import { contactCreateSchema } from '@/lib/validators';

export const POST: APIRoute = async ({ request, url, site, clientAddress }) => {
  try {
    const ip = getClientIp(request, clientAddress);
    const limit = checkPublicRateLimit('contact', ip, 6, 10 * 60 * 1000);
    if (!limit.allowed) {
      return errorResponse(
        `Terlalu banyak pesan dikirim. Silakan tunggu ${limit.retryAfterSec} detik sebelum mengirim lagi.`,
        429,
      );
    }

    const body = await request.json();
    if (isHoneypotTriggered(body)) {
      return errorResponse('Permintaan otomatis tidak dapat diproses.', 400);
    }

    const parsed = contactCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        parsed.error.issues[0]?.message || 'Mohon lengkapi formulir pesan dengan benar.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const db = getDb();
    const [created, settings] = await Promise.all([
      db.createMessage(parsed.data),
      db.getSettings(),
    ]);

    const origin = resolveSiteOrigin(request, url, site);
    await notifyNewContact(settings, created, origin);

    return jsonResponse({ ok: true, id: created.id }, 201);
  } catch {
    return errorResponse('Gagal mengirim pesan. Silakan coba beberapa saat lagi.', 400);
  }
};
