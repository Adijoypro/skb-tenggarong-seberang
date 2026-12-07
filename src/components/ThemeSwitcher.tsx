import { useEffect, useRef, useState } from 'react';
import { Palette, Check, RotateCcw, Type } from 'lucide-react';
import { THEME_PRESETS, isDarkTheme, normalizeThemeId, type ThemeId } from '@/lib/themes';

interface Props {
  defaultTheme: ThemeId;
  compact?: boolean;
}

export default function ThemeSwitcher({ defaultTheme, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<ThemeId>(defaultTheme);
  const [hasCustomTheme, setHasCustomTheme] = useState(false);
  const [textScale, setTextScale] = useState<'normal' | 'large'>('normal');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('skb-theme-v3');
      if (saved) {
        setActiveTheme(normalizeThemeId(saved));
        setHasCustomTheme(true);
      } else {
        setActiveTheme(defaultTheme);
        setHasCustomTheme(false);
      }
      const savedScale = localStorage.getItem('skb-text-scale');
      if (savedScale === 'large') setTextScale('large');
    } catch {
      setActiveTheme(defaultTheme);
    }
  }, [defaultTheme]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const applyTheme = (id: ThemeId, persist = true) => {
    const dark = isDarkTheme(id);
    document.documentElement.setAttribute('data-theme', id);
    document.documentElement.setAttribute('data-color-mode', dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', dark);
    setActiveTheme(id);
    try {
      if (persist) {
        localStorage.setItem('skb-theme-v3', id);
        setHasCustomTheme(true);
      } else {
        localStorage.removeItem('skb-theme-v3');
        setHasCustomTheme(false);
      }
    } catch {
      // ignore
    }
  };

  const applyScale = (next: 'normal' | 'large') => {
    document.documentElement.setAttribute('data-text-scale', next);
    setTextScale(next);
    try {
      localStorage.setItem('skb-text-scale', next);
    } catch {
      // ignore
    }
  };

  const currentPreset = THEME_PRESETS.find((t) => t.id === activeTheme) || THEME_PRESETS[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Pilih tema tampilan dan ukuran baca"
        className="skb-nav-control inline-flex h-9 w-9 sm:h-10 sm:w-auto items-center justify-center gap-2 rounded-full border border-line bg-surface-subtle p-0 sm:px-3 text-xs font-semibold text-ink hover:border-accent transition-colors cursor-pointer"
      >
        <span
          className="hidden sm:inline-block h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
          style={{ backgroundColor: currentPreset.swatches[2] }}
        />
        {!compact && <span className="hidden xl:inline">Tema</span>}
        <Palette className="skb-nav-control-icon h-4 w-4 sm:h-3.5 sm:w-3.5 text-ink-muted" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pengaturan Tema & Kenyamanan Baca"
          className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-line bg-surface p-3 shadow-2xl z-[80]"
        >
          <div className="mb-2 flex items-center justify-between px-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Tema Tampilan
            </span>
            {hasCustomTheme && (
              <button
                type="button"
                onClick={() => applyTheme(defaultTheme, false)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent-soft-ink hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Default
              </button>
            )}
          </div>

          <div className="space-y-1">
            {THEME_PRESETS.map((preset) => {
              const selected = activeTheme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyTheme(preset.id, true)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-accent-soft text-accent-soft-ink ring-1 ring-accent/30'
                      : 'text-ink hover:bg-surface-subtle'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex -space-x-1 shrink-0">
                      {preset.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold leading-tight">{preset.name}</p>
                      <p className="truncate text-[10px] opacity-75">{preset.tagline}</p>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Reading Comfort Scale */}
          <div className="mt-3 border-t border-line pt-3 px-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                <Type className="h-3.5 w-3.5" />
                Ukuran Baca
              </span>
              <div className="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => applyScale('normal')}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    textScale === 'normal'
                      ? 'bg-accent text-accent-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => applyScale('large')}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    textScale === 'large'
                      ? 'bg-accent text-accent-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
