'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Round 7, Part C: the sticky mini navbar (Emergent reference, measured:
 * white at 85% with a blur and a bottom border; links 14px semibold with a
 * 2px bottom border that turns red for the active section). It sticks just
 * under our floating navbar, scrolls sideways on phones, and underlines the
 * section you are reading (scrollspy). Clicking a link scrolls smoothly (the
 * site's own `scroll-behavior`), and each section's scroll margin keeps its
 * heading clear of both bars.
 */

export interface TourSection {
  id: string;
  label: string;
}

/** A section counts as "being read" once its top passes this line (both bars plus a little air). */
export const SCROLLSPY_LINE_PX = 170;

export function TourSectionNav({ sections }: { sections: TourSection[] }) {
  const [active, setActive] = useState<string | null>(null);
  // While stuck, a cream band fills the strip above the bar so page text does not show between it and the floating navbar.
  const [stuck, setStuck] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLUListElement>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const measure = () => {
      frame.current = null;
      let current: string | null = null;
      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element && element.getBoundingClientRect().top <= SCROLLSPY_LINE_PX) current = section.id;
      }
      setActive((previous) => (previous === current ? previous : current));
      const nav = navRef.current;
      if (nav) {
        const isStuck = Math.abs(nav.getBoundingClientRect().top - parseFloat(getComputedStyle(nav).top)) < 1 && window.scrollY > 0;
        setStuck((previous) => (previous === isStuck ? previous : isStuck));
      }
    };
    const schedule = () => {
      if (frame.current === null) frame.current = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, [sections]);

  // Keep the active link in view inside the sideways-scrolling row (phones).
  useEffect(() => {
    const row = rowRef.current;
    const link = active ? row?.querySelector<HTMLElement>(`[data-section="${active}"]`) : null;
    if (!row || !link) return;
    const left = link.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft || left + link.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollTo({ left: Math.max(0, left - 16) });
    }
  }, [active]);

  if (sections.length === 0) return null;

  return (
    <nav
      ref={navRef}
      aria-label="On this page"
      data-stuck={stuck || undefined}
      className="sticky top-[84px] z-30 border-b border-stone-200 bg-white/85 backdrop-blur before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:hidden before:h-[88px] before:bg-redux-cream data-[stuck]:before:block sm:top-[88px] sm:before:h-[92px]"
      data-testid="tour-section-nav"
    >
      <ul ref={rowRef} className="no-scrollbar mx-auto flex max-w-[1320px] gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
        {sections.map((section) => {
          const isActive = section.id === active;
          return (
            <li key={section.id} className="flex-none">
              <a
                href={`#${section.id}`}
                data-section={section.id}
                aria-current={isActive ? 'location' : undefined}
                className={`block border-b-2 px-4 py-3.5 text-sm font-semibold outline-none transition-colors focus-visible:bg-redux-crimson-tint ${
                  isActive ? 'border-redux-crimson text-redux-crimson' : 'border-transparent text-redux-ink-mute hover:border-redux-crimson hover:text-redux-crimson'
                }`}
              >
                {section.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
