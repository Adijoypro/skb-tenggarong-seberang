import { useState, type FormEvent } from 'react';
import { Send, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

const SUBJECTS = [
  'Informasi Pendaftaran / PPDB',
  'Program Kesetaraan (Paket A/B/C)',
  'Kursus & Pelatihan Vokasi',
  'PAUD Terpadu & Taman Bacaan',
  'Kemitraan & Kerja Sama',
  'Lainnya',
];

export default function ContactForm() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: SUBJECTS[0],
    message: '',
    website: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal mengirim pesan.');
      } else {
        setSuccess(true);
        setForm({ name: '', email: '', phone: '', subject: SUBJECTS[0], message: '', website: '' });
      }
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <h3 className="mt-3 font-heading text-xl font-bold text-on-band">Pesan Anda Telah Terkirim</h3>
        <p className="mt-1.5 text-sm text-on-band-muted">
          Terima kasih telah menghubungi SKB Tenggarong Seberang. Pesan Anda sudah masuk ke kotak masuk admin dan akan segera kami balas.
        </p>
        <button
          type="button"
          onClick={() => setSuccess(false)}
          className="mt-5 rounded-xl bg-accent px-5 py-2.5 text-xs font-extrabold text-accent-ink hover:bg-accent-hover transition-colors cursor-pointer"
        >
          Kirim Pesan Lain
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Invisible anti-bot honeypot field */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={form.website}
        onChange={(e) => setForm({ ...form, website: e.target.value })}
        className="sr-only"
      />
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className="block text-[11px] font-bold uppercase tracking-wider text-on-band-muted">
            Nama Lengkap *
          </label>
          <input
            id="c-name"
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Contoh: Budi Santoso"
            className="mt-1.5 w-full rounded-xl border border-line-band bg-band-elevated px-4 py-3 text-sm text-on-band placeholder:text-on-band-muted/60 focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="c-phone" className="block text-[11px] font-bold uppercase tracking-wider text-on-band-muted">
            No. WhatsApp (Opsional)
          </label>
          <input
            id="c-phone"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="0812xxxxxxxx"
            className="mt-1.5 w-full rounded-xl border border-line-band bg-band-elevated px-4 py-3 text-sm text-on-band placeholder:text-on-band-muted/60 focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-email" className="block text-[11px] font-bold uppercase tracking-wider text-on-band-muted">
            Email Aktif *
          </label>
          <input
            id="c-email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="nama@email.com"
            className="mt-1.5 w-full rounded-xl border border-line-band bg-band-elevated px-4 py-3 text-sm text-on-band placeholder:text-on-band-muted/60 focus:border-accent focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="c-subject" className="block text-[11px] font-bold uppercase tracking-wider text-on-band-muted">
            Topik Pertanyaan *
          </label>
          <select
            id="c-subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-line-band bg-band-elevated px-4 py-3 text-sm text-on-band focus:border-accent focus:outline-none"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s} className="bg-band text-on-band">
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="c-message" className="block text-[11px] font-bold uppercase tracking-wider text-on-band-muted">
          Pesan Anda *
        </label>
        <textarea
          id="c-message"
          rows={4}
          required
          minLength={10}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Tuliskan pertanyaan atau kebutuhan Anda secara jelas..."
          className="mt-1.5 w-full rounded-xl border border-line-band bg-band-elevated px-4 py-3 text-sm text-on-band placeholder:text-on-band-muted/60 focus:border-accent focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-7 text-sm font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {loading ? 'Mengirim...' : 'Kirim Pesan Sekarang'}
      </button>
    </form>
  );
}
