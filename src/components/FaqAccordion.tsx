import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '@/lib/types';

interface Props {
  items: FaqItem[];
}

export default function FaqAccordion({ items }: Props) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {items.map((item, idx) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="transition-colors">
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-heading text-base font-bold text-ink hover:bg-surface-subtle/60 transition-colors cursor-pointer"
            >
              <span className="flex items-baseline gap-3">
                <span className="text-xs font-bold text-ink-muted tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{item.question}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-accent transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-6 pb-5 pl-13 text-sm leading-relaxed text-ink-secondary">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
