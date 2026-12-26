import type { ContactMessage, PpdbRegistration, SiteSettings } from './types';
import { buildWhatsappLink } from './utils';

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function resolveTelegramCreds(settings: SiteSettings, override?: { botToken?: string; chatId?: string }) {
  const token = (
    override?.botToken ||
    settings.telegramBotToken ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  ).trim();
  const chatId = (
    override?.chatId ||
    settings.telegramChatId ||
    process.env.TELEGRAM_CHAT_ID ||
    ''
  ).trim();
  return { token, chatId };
}

export async function sendTelegramMessage(
  settings: SiteSettings,
  htmlMessage: string,
  override?: { botToken?: string; chatId?: string },
): Promise<{ sent: boolean; error?: string }> {
  const { token, chatId } = resolveTelegramCreds(settings, override);
  if (!token || !chatId) {
    return { sent: false, error: 'Token Bot atau Chat ID Telegram belum diisi.' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlMessage,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
    if (!res.ok || !data.ok) {
      return { sent: false, error: data.description || `Telegram API error (${res.status})` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : 'Gagal menghubungi server Telegram.' };
  }
}

export async function notifyNewPpdb(
  settings: SiteSettings,
  reg: PpdbRegistration,
  siteOrigin: string,
): Promise<void> {
  const waLink = buildWhatsappLink(
    reg.phone,
    `Halo ${reg.fullName}, terima kasih telah mendaftar di ${settings.schoolName} (${reg.registrationCode}).`,
  );
  const statusUrl = `${siteOrigin}/cek-status?q=${encodeURIComponent(reg.registrationCode)}`;
  const adminUrl = `${siteOrigin}/admin`;

  const lines = [
    `📥 <b>PENDAFTAR PPDB BARU — ${escapeHtml(settings.shortName || settings.schoolName)}</b>`,
    ``,
    `• <b>Kode:</b> <code>${escapeHtml(reg.registrationCode)}</code>`,
    `• <b>Nama:</b> ${escapeHtml(reg.fullName)} (${reg.gender === 'L' ? 'Laki-laki' : 'Perempuan'})`,
    `• <b>Program:</b> ${escapeHtml(reg.programTitle)}`,
    `• <b>WhatsApp:</b> <a href="${escapeHtml(waLink)}">${escapeHtml(reg.phone)}</a>`,
    `• <b>Pendidikan:</b> ${escapeHtml(reg.lastEducation)}`,
    `• <b>Berkas Digital:</b> ${reg.attachmentUrl ? '✅ Terlampir' : 'Belum dilampirkan (offline)'}`,
    reg.notes ? `• <b>Catatan:</b> ${escapeHtml(reg.notes)}` : '',
    ``,
    `🔗 <a href="${escapeHtml(adminUrl)}">Buka Panel Admin</a>  |  <a href="${escapeHtml(statusUrl)}">Cek Status</a>`,
  ].filter((v) => v !== '');

  await sendTelegramMessage(settings, lines.join('\n')).catch(() => undefined);
}

export async function notifyNewContact(
  settings: SiteSettings,
  msg: ContactMessage,
  siteOrigin: string,
): Promise<void> {
  const excerpt = msg.message.length > 260 ? `${msg.message.slice(0, 257)}...` : msg.message;
  const adminUrl = `${siteOrigin}/admin`;

  const lines = [
    `💬 <b>PESAN KONTAK BARU — ${escapeHtml(settings.shortName || settings.schoolName)}</b>`,
    ``,
    `• <b>Pengirim:</b> ${escapeHtml(msg.name)}`,
    `• <b>Topik:</b> ${escapeHtml(msg.subject)}`,
    `• <b>Kontak:</b> ${escapeHtml(msg.email)}${msg.phone ? ` • ${escapeHtml(msg.phone)}` : ''}`,
    ``,
    `<i>“${escapeHtml(excerpt)}”</i>`,
    ``,
    `🔗 <a href="${escapeHtml(adminUrl)}">Balas dari Panel Admin</a>`,
  ];

  await sendTelegramMessage(settings, lines.join('\n')).catch(() => undefined);
}
