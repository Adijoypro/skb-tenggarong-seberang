import { useEffect, useState } from 'react';
import { X, Calendar, ZoomIn } from 'lucide-react';
import type { GalleryCategory, GalleryItem } from '@/lib/types';
import { formatDateId } from '@/lib/utils';

interface Props {
  items: GalleryItem[];
}

const CATEGORIES: Array<'Semua' | GalleryCategory> = [
  'Semua',
  'Pelatihan',
  'Kegiatan',
  'PAUD',
  'TBM',
  'Fasilitas',
];

export default function GalleryGrid({ items }: Props) {
  const [activeCategory, setActiveCategory] = useState<'Semua' | GalleryCategory>('Semua');
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered =
    activeCategory === 'Semua'
      ? items
      : items.filter((item) => item.category === activeCategory);

  return (
    <div>
      {/* Editorial Filter Tabs */}
      <div className="mb-7 sm:mb-10 flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto skb-no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-line pb-4 sm:pb-5">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold tracking-wide transition-all cursor-pointer ${
                active
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'border border-line bg-surface text-ink-secondary hover:border-accent hover:text-ink'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="skb-card rounded-2xl p-12 text-center">
          <p className="font-heading text-base font-bold text-ink">Belum ada dokumentasi di kategori {activeCategory}.</p>
          <p className="mt-1 text-sm text-ink-muted">Admin dapat menambahkan foto baru kapan saja dari Portal Admin.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group skb-card skb-card-interactive overflow-hidden rounded-2xl text-left cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-band">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-band/85 px-3 py-1 text-[11px] font-bold text-on-band backdrop-blur-sm">
                  {item.category}
                </span>
                <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink opacity-0 shadow-md transition-all group-hover:opacity-100">
                  <ZoomIn className="h-4 w-4" />
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-heading text-lg font-bold text-ink group-hover:text-accent transition-colors">
                  {item.title}
                </h3>
                {item.caption && (
                  <p className="mt-1.5 line-clamp-2 text-sm text-ink-secondary">{item.caption}</p>
                )}
                {item.eventDate && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateId(item.eventDate)}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-line-band bg-band shadow-2xl">
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup tampilan foto"
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-band/80 text-on-band hover:bg-accent hover:text-accent-ink transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={selected.imageUrl}
              alt={selected.title}
              className="max-h-[68vh] w-full object-contain bg-black"
            />
            <div className="p-5 text-on-band">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-accent px-2.5 py-0.5 font-bold text-accent-ink">
                  {selected.category}
                </span>
                {selected.eventDate && <span className="text-on-band-muted">{formatDateId(selected.eventDate)}</span>}
              </div>
              <h3 className="mt-2 font-heading text-xl font-bold">{selected.title}</h3>
              {selected.caption && <p className="mt-1 text-sm text-on-band-muted">{selected.caption}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
