import { useEffect, useRef, useState } from 'react';
import { Search, X, ArrowRight, GraduationCap, Newspaper, Compass } from 'lucide-react';

export interface SearchItem {
  title: string;
  subtitle: string;
  href: string;
  type: 'program' | 'berita' | 'halaman';
}

interface SearchModalProps {
  items: SearchItem[];
}

export default function SearchModal({ items }: SearchModalProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const filtered = query.trim()
    ? items.filter((item) =>
        `${item.title} ${item.subtitle} ${item.type}`.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : items.slice(0, 6);

  const renderIcon = (type: SearchItem['type']) => {
    if (type === 'program') return <GraduationCap className="h-4 w-4 text-accent-soft-ink" />;
    if (type === 'berita') return <Newspaper className="h-4 w-4 text-accent-soft-ink" />;
    return <Compass className="h-4 w-4 text-ink-muted" />;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Cari informasi (Ctrl+K)"
        className="skb-nav-control inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-2 rounded-full border border-line bg-surface-subtle p-0 sm:px-3.5 text-xs font-semibold text-ink-secondary hover:border-accent hover:text-ink transition-colors cursor-pointer"
      >
        <Search className="skb-nav-control-icon h-4 w-4 sm:h-3.5 sm:w-3.5 text-accent-soft-ink" />
        <span className="hidden lg:inline">Cari...</span>
        <kbd className="hidden xl:inline-block rounded-full border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian cepat"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-5 w-5 text-accent shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari program belajar, berita, PPDB, atau halaman..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup pencarian"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-ink-muted">
                  Tidak ada hasil untuk "<span className="font-semibold text-ink">{query}</span>".
                </div>
              ) : (
                <ul className="space-y-1">
                  {filtered.map((item) => (
                    <li key={`${item.type}-${item.href}-${item.title}`}>
                      <a
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="group flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 hover:bg-surface-subtle transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft">
                            {renderIcon(item.type)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                              {item.title}
                            </p>
                            <p className="truncate text-xs text-ink-muted">{item.subtitle}</p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted group-hover:translate-x-0.5 group-hover:text-accent transition-transform" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-surface-subtle px-4 py-2.5 text-[11px] text-ink-muted">
              <span>Tekan ESC untuk menutup</span>
              <a href="/cek-status" className="font-bold text-accent-soft-ink hover:underline">
                Cek Status PPDB →
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
