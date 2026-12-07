import { useState, type FormEvent } from 'react';
import { Lock, Mail, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';

interface Props {
  isSupabaseMode: boolean;
}

export default function LoginForm({ isSupabaseMode }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login gagal. Periksa kembali kredensial Anda.');
        setPassword('');
      } else {
        window.location.replace('/admin');
      }
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="skb-card w-full max-w-md overflow-hidden rounded-2xl">
      <div className="bg-band px-8 py-7 text-center text-on-band">
        <img src="/assets/logo-mark.png" alt="Logo SKB" className="mx-auto h-16 w-16 object-contain" />
        <h1 className="mt-4 font-heading text-2xl font-extrabold tracking-tight">Portal Admin SKB</h1>
        <p className="mt-1 text-xs text-on-band-muted">
          Masuk untuk mengelola PPDB, Berita, Program, Tema & Pengaturan Lembaga
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-8">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="admin-email" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Email / Username Admin
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="admin-email"
              type="text"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@skbtenggarongseberang.sch.id"
              className="w-full rounded-xl border border-line bg-surface-subtle py-3 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-pass" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
            Kata Sandi
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="admin-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-line bg-surface-subtle py-3 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-extrabold text-accent-ink hover:bg-accent-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memverifikasi...
            </>
          ) : (
            <>
              Masuk ke Dashboard
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        {!isSupabaseMode && (
          <div className="rounded-xl border border-line bg-surface-subtle p-3.5 text-xs text-ink-muted">
            <p className="font-bold text-ink">Mode Pengembangan Lokal Aktif</p>
            <p className="mt-1">
              Default kredensial (<code className="font-semibold text-ink">.env</code>):{' '}
              <code className="font-semibold text-ink">admin</code> /{' '}
              <code className="font-semibold text-ink">SkbAdmin#2026</code>
            </p>
          </div>
        )}

        <div className="space-y-2 pt-1 text-center">
          <a href="/" className="block text-xs font-semibold text-ink-muted hover:text-ink transition-colors">
            ← Kembali ke Website Publik
          </a>
          <p className="text-[11px] text-ink-muted">
            Dikembangkan oleh{' '}
            <a
              href="https://adijoyportfolio.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink hover:text-accent hover:underline transition-colors"
            >
              codejoy | Adi Saputra, S.Kom
            </a>
          </p>
        </div>
      </form>
    </div>
  );
}
