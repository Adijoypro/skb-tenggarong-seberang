import { useState, type FormEvent } from 'react';
import { Save, Check, Palette, Bell, Send, Globe } from 'lucide-react';
import { THEME_PRESETS, isDarkTheme, normalizeThemeId, type ThemeId } from '@/lib/themes';
import type { SiteSettings } from '@/lib/types';

interface Props {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function SettingsTab({ settings, onRefresh, onToast }: Props) {
  const [form, setForm] = useState<SiteSettings>({
    ...settings,
    accreditation: settings.accreditation ?? 'Akreditasi A',
    npsn: settings.npsn ?? '',
    history: settings.history ?? '',
    vision: settings.vision ?? '',
    missions: Array.isArray(settings.missions) ? settings.missions : [],
    telegramBotToken: settings.telegramBotToken ?? '',
    telegramChatId: settings.telegramChatId ?? '',
    googleSiteVerification: settings.googleSiteVerification ?? '',
    defaultTheme: normalizeThemeId(settings.defaultTheme),
  });
  const [missionsText, setMissionsText] = useState((settings.missions ?? []).join('\n'));
  const [saving, setSaving] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);

  const handleTestTelegram = async () => {
    setTestingTelegram(true);
    try {
      const res = await fetch('/api/admin/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: form.telegramBotToken || '',
          chatId: form.telegramChatId || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tes Telegram gagal');
      onToast(data.message || 'Pesan tes terkirim ke Telegram!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengirim tes Telegram.', 'error');
    } finally {
      setTestingTelegram(false);
    }
  };

  const previewTheme = (id: ThemeId) => {
    const dark = isDarkTheme(id);
    setForm({ ...form, defaultTheme: id });
    document.documentElement.setAttribute('data-theme', id);
    document.documentElement.setAttribute('data-color-mode', dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.removeItem('skb-theme-v3');
    } catch {
      // ignore
    }
  };

  const normalizeMapsEmbedInput = (raw: string) => {
    const trimmed = raw.trim();
    const iframeMatch = trimmed.match(/src=["']([^"']+)["']/i);
    return iframeMatch ? iframeMatch[1].trim() : trimmed;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: SiteSettings = {
        ...form,
        missions: missionsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan pengaturan');
      onToast('Pengaturan instansi & tema default disimpan — langsung aktif di web publik.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Pengaturan Instansi & Tema</h2>
          <p className="text-sm text-ink-muted">
            Satu sumber data untuk seluruh halaman publik: tema default, status PPDB, tahun ajaran, dan kontak resmi.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-xs font-extrabold text-accent-ink hover:bg-accent-hover cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </div>

      {/* Default Website Theme Picker */}
      <div className="skb-card rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <h3 className="inline-flex items-center gap-2 font-heading text-lg font-bold text-ink">
              <Palette className="h-5 w-5 text-accent" />
              Tema Default Website Publik
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              Tema ini langsung aktif untuk setiap pengunjung baru. Pengunjung tetap dapat mengganti preferensi temanya sendiri dari navbar.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {THEME_PRESETS.map((preset) => {
            const active = form.defaultTheme === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => previewTheme(preset.id)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-accent bg-accent-soft ring-1 ring-accent/30'
                    : 'border-line bg-surface-subtle hover:border-accent/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex -space-x-1.5 shrink-0">
                    {preset.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-6 w-6 rounded-full border border-black/15 shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-bold text-ink">{preset.name}</p>
                    <p className="truncate text-[11px] text-ink-muted">{preset.tagline}</p>
                  </div>
                </div>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* PPDB Switch Card */}
      <div className="skb-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h3 className="font-heading text-lg font-bold text-ink">Status Pendaftaran PPDB Online</h3>
            <p className="text-xs text-ink-muted">
              Jika dimatikan, formulir PPDB otomatis ditutup dan menampilkan tombol kontak WhatsApp admin.
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={form.ppdbOpen}
              onChange={(e) => setForm({ ...form, ppdbOpen: e.target.checked })}
              className="h-5 w-5 accent-accent"
            />
            <span className="text-sm font-bold text-ink">{form.ppdbOpen ? 'DIBUKA' : 'DITUTUP'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Tahun Ajaran</label>
            <input
              type="text"
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Periode PPDB</label>
            <input
              type="text"
              value={form.ppdbPeriod}
              onChange={(e) => setForm({ ...form, ppdbPeriod: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-ink-muted">Teks Bar Pengumuman Atas</label>
            <input
              type="text"
              value={form.ppdbAnnouncement}
              onChange={(e) => setForm({ ...form, ppdbAnnouncement: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Identity & Contact Card */}
      <div className="skb-card rounded-2xl p-6 space-y-4 text-sm">
        <h3 className="font-heading text-lg font-bold text-ink">Identitas & Kontak Resmi</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Nama Lembaga</label>
            <input
              type="text"
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Nama Kepala SKB</label>
            <input
              type="text"
              value={form.headmasterName}
              onChange={(e) => setForm({ ...form, headmasterName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Nomor WA (Format 628...)</label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Tampilan Nomor Telepon</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Email Resmi</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Jam Layanan</label>
            <input
              type="text"
              value={form.operatingHours}
              onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-ink-muted">Alamat Lengkap</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">
              YouTube Video ID Profil (Opsional)
            </label>
            <input
              type="text"
              value={form.profileVideoYoutubeId}
              onChange={(e) => setForm({ ...form, profileVideoYoutubeId: e.target.value })}
              placeholder="Contoh: dQw4w9WgXcQ (kosong = pakai MP4 lokal)"
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Total Warga Belajar Aktif</label>
            <input
              type="number"
              value={form.activeLearnersCount}
              onChange={(e) => setForm({ ...form, activeLearnersCount: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Status Akreditasi</label>
            <input
              type="text"
              value={form.accreditation}
              onChange={(e) => setForm({ ...form, accreditation: e.target.value })}
              placeholder="Contoh: Akreditasi A"
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">NPSN (Opsional)</label>
            <input
              type="text"
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              placeholder="Nomor Pokok Sekolah Nasional"
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 font-mono text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Tahun Berdiri</label>
            <input
              type="number"
              value={form.foundedYear}
              onChange={(e) => setForm({ ...form, foundedYear: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Link Instagram (Opsional)</label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/akun_skb"
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Link Facebook (Opsional)</label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/halaman_skb"
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Link YouTube (Opsional)</label>
            <input
              type="url"
              value={form.youtubeUrl}
              onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              placeholder="https://youtube.com/@channel_skb"
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-ink-muted">Kutipan Singkat Kepala SKB</label>
            <input
              type="text"
              value={form.headmasterQuote}
              onChange={(e) => setForm({ ...form, headmasterQuote: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-ink-muted">Teks Sambutan Kepala SKB</label>
            <textarea
              rows={3}
              value={form.headmasterWelcome}
              onChange={(e) => setForm({ ...form, headmasterWelcome: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
        </div>
      </div>

      {/* Sejarah, Visi & Misi Dinamis */}
      <div className="skb-card rounded-2xl p-6 space-y-4 text-sm">
        <div>
          <h3 className="font-heading text-lg font-bold text-ink">Profil Lembaga: Sejarah, Visi &amp; Misi</h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            Tampil otomatis di halaman <strong>Profil Lembaga</strong>. Pisahkan paragraf sejarah dengan baris kosong, dan tulis 1 poin misi per baris.
          </p>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Sejarah Singkat Lembaga</label>
            <textarea
              rows={5}
              value={form.history}
              onChange={(e) => setForm({ ...form, history: e.target.value })}
              placeholder="Ceritakan sejarah berdiri dan perkembangan SKB..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink leading-relaxed"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Visi Lembaga</label>
            <textarea
              rows={2}
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              placeholder="Menjadi pusat pendidikan nonformal unggulan..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">
              Misi Lembaga (1 baris = 1 poin misi)
            </label>
            <textarea
              rows={4}
              value={missionsText}
              onChange={(e) => setMissionsText(e.target.value)}
              placeholder="Menyelenggarakan program pendidikan kesetaraan...&#10;Menyediakan pelatihan kecakapan hidup..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink leading-relaxed"
            />
          </div>
        </div>
      </div>

      {/* Google Maps Location Card */}
      <div className="skb-card rounded-2xl p-6 space-y-4 text-sm">
        <div>
          <h3 className="font-heading text-lg font-bold text-ink">Lokasi Peta (Google Maps)</h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            Buka lokasi SKB di Google Maps → klik <strong>Bagikan (Share)</strong> → salin tautan untuk tombol arah, dan pilih tab <strong>Sematkan peta (Embed a map)</strong> lalu tempel langsung kode iframe atau URL-nya di bawah.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">
              Link Tombol "Buka Google Maps"
            </label>
            <input
              type="url"
              value={form.mapsLink}
              onChange={(e) => setForm({ ...form, mapsLink: e.target.value })}
              placeholder="https://maps.app.goo.gl/..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">
              URL Embed Peta (Boleh tempel langsung kode &lt;iframe&gt; dari Google Maps)
            </label>
            <input
              type="text"
              value={form.mapsEmbedUrl}
              onChange={(e) => setForm({ ...form, mapsEmbedUrl: normalizeMapsEmbedInput(e.target.value) })}
              placeholder="https://www.google.com/maps/embed?pb=..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 font-mono text-xs text-ink"
            />
          </div>
          {form.mapsEmbedUrl && (
            <div className="overflow-hidden rounded-xl border border-line bg-canvas">
              <iframe
                src={form.mapsEmbedUrl}
                title="Preview Peta Lokasi SKB"
                className="h-56 w-full border-0"
                loading="lazy"
              />
            </div>
          )}
        </div>
      </div>

      {/* Notifikasi Telegram Admin & Integrasi Google Search Console */}
      <div className="skb-card rounded-2xl p-6 space-y-5 text-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-line pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="inline-flex items-center gap-2 font-heading text-lg font-bold text-ink">
              <Bell className="h-5 w-5 text-accent" />
              Notifikasi Instan Telegram Admin (Gratis)
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              Terima notifikasi langsung di HP Telegram setiap ada pendaftar PPDB baru atau pesan kontak masuk.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTestTelegram}
            disabled={testingTelegram}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-accent/40 bg-accent-soft px-3.5 text-xs font-extrabold text-accent-soft-ink hover:bg-accent hover:text-accent-ink disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {testingTelegram ? 'Mengirim Tes...' : 'Kirim Tes Notif'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Telegram Bot Token (dari @BotFather)</label>
            <input
              type="password"
              autoComplete="off"
              value={form.telegramBotToken || ''}
              onChange={(e) => setForm({ ...form, telegramBotToken: e.target.value })}
              placeholder="Contoh: 7123456789:AAH..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 font-mono text-xs text-ink"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-ink-muted">Telegram Chat ID / Group ID</label>
            <input
              type="text"
              value={form.telegramChatId || ''}
              onChange={(e) => setForm({ ...form, telegramChatId: e.target.value })}
              placeholder="Contoh: 123456789 atau -100..."
              className="mt-1 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 font-mono text-xs text-ink tabular-nums"
            />
          </div>
        </div>

        <p className="rounded-xl bg-surface-subtle px-3.5 py-2.5 text-xs leading-relaxed text-ink-secondary">
          <strong>Cara setup 1 menit:</strong> (1) Chat <code>@BotFather</code> di Telegram → ketik <code>/newbot</code> untuk dapat <strong>Bot Token</strong>. (2) Klik <strong>Start</strong> di bot baru kamu, lalu cek Chat ID lewat <code>@userinfobot</code>. (3) Tempel keduanya di atas → klik <strong>Kirim Tes Notif</strong> → klik <strong>Simpan Pengaturan</strong>.
        </p>

        <div className="border-t border-line pt-4">
          <label className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-ink-muted">
            <Globe className="h-3.5 w-3.5 text-accent" />
            Kode Verifikasi Google Search Console (Opsional)
          </label>
          <input
            type="text"
            value={form.googleSiteVerification || ''}
            onChange={(e) => setForm({ ...form, googleSiteVerification: e.target.value })}
            placeholder="Tempel nilai content=&quot;...&quot; dari Google Search Console (tag HTML)"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface-subtle px-3.5 py-2.5 font-mono text-xs text-ink"
          />
        </div>
      </div>
    </form>
  );
}
