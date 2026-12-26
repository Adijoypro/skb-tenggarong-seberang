import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
import { errorResponse, jsonResponse, requireAdminApi } from '@/lib/http';
import { sendTelegramMessage } from '@/lib/notify';

export const POST: APIRoute = async ({ request, cookies }) => {
  const guard = requireAdminApi(cookies, request);
  if ('response' in guard) return guard.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      botToken?: string;
      chatId?: string;
    };
    const settings = await getDb().getSettings();
    const now = new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date());

    const result = await sendTelegramMessage(
      settings,
      `✅ <b>Tes Notifikasi Telegram Berhasil!</b>\n\nPortal <b>${settings.schoolName}</b> kini terhubung. Setiap pendaftaran PPDB atau pesan kontak baru akan langsung masuk ke chat ini.\n\n<i>Waktu tes: ${now}</i>`,
      {
        botToken: body.botToken?.trim() || undefined,
        chatId: body.chatId?.trim() || undefined,
      },
    );

    if (!result.sent) {
      return errorResponse(result.error || 'Gagal mengirim pesan tes Telegram.', 400);
    }

    return jsonResponse({ ok: true, message: 'Pesan tes berhasil dikirim ke Telegram!' });
  } catch {
    return errorResponse('Terjadi kesalahan saat menguji Telegram Bot.', 500);
  }
};
