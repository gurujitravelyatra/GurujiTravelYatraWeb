'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface LegalTocItem {
  id: string;
  label: string;
}

export interface LegalTocProps {
  items: readonly LegalTocItem[];
}

/**
 * Round 9, Part 4 — the legal pages' table of contents.
 *
 * lg and up: a sticky list on the left; the section being read is
 * highlighted (one IntersectionObserver, no scroll listener).
 * Below lg: a collapsible "On this page" menu above the text, which closes
 * again when a section is picked. Hidden when printing.
 */
export function LegalToc({ items }: LegalTocProps) {
  const [active, setActive] = useState(items[0]?.id ?? '');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        // The first section (in page order) inside the reading band wins.
        const current = items.find((item) => visible.get(item.id));
        if (current) setActive(current.id);
      },
      // A band from just under the floating navbar to 60% down the screen.
      { rootMargin: '-120px 0px -40% 0px' }
    );
    for (const item of items) {
      const section = document.getElementById(item.id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);

  const list = (onPick?: () => void) => (
    <ol className="flex flex-col gap-0.5">
      {items.map((item, index) => {
        const isActive = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={onPick}
              aria-current={isActive ? 'location' : undefined}
              className={`flex gap-2.5 rounded-xl border-l-2 px-3 py-1.5 text-sm leading-snug outline-none transition-colors focus-visible:ring-2 focus-visible:ring-redux-crimson ${
                isActive
                  ? 'border-redux-crimson bg-redux-crimson-tint font-semibold text-redux-crimson-dark'
                  : 'border-transparent text-redux-ink-mute hover:bg-white hover:text-redux-ink'
              }`}
            >
              <span className="w-5 flex-none tabular-nums">{index + 1}.</span>
              <span>{item.label}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <nav
      aria-label="On this page"
      data-testid="legal-toc"
      className="no-scrollbar print:hidden lg:sticky lg:top-[140px] lg:max-h-[calc(100vh-160px)] lg:overflow-y-auto"
    >
      {/* Below lg: one collapsible menu. */}
      <details
        open={menuOpen}
        onToggle={(event) => setMenuOpen(event.currentTarget.open)}
        className="group rounded-2xl border border-stone-200/80 bg-white lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-bold text-redux-ink outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson [&::-webkit-details-marker]:hidden">
          On this page
          <ChevronDown size={18} aria-hidden="true" className="text-redux-crimson transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="border-t border-stone-100 px-2 pb-3 pt-2">
          {list(() => setMenuOpen(false))}
        </div>
      </details>

      {/* lg and up: sticky list. */}
      <div className="hidden lg:block">
        <p className="mb-3 px-3 text-xs font-bold uppercase tracking-widest2 text-redux-ink-mute">On this page</p>
        {list()}
      </div>
    </nav>
  );
}
