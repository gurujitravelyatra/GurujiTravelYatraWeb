'use client';

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

import { Reveal } from './Reveal';

export interface FeatureBox {
  key: string;
  icon: ReactNode;
  title: string;
  description: string;
}

export interface FeatureBoxRowProps {
  items: readonly FeatureBox[];
  /** Accessible name of the list, e.g. "Why travel with GTY". */
  label: string;
  /** Column classes from 768px up, e.g. "md:grid-cols-2 lg:grid-cols-5". Desktop layout lives here, untouched by the mobile row. */
  desktopGridClassName: string;
  /** Outer spacing / container width. */
  className?: string;
}

/** Below this width the boxes are a horizontal row ("mobile" = below 768px). */
const MOBILE_QUERY = '(max-width: 767.98px)';

/**
 * Round 4 (2026-11-18), Parts 4 and 10c — the cream "feature box" grid of the
 * home page's "Why Travel With GTY?" section, shared with the
 * "Why Plan With Guruji" section on /customize-tours.
 *
 * From 768px up it is exactly the grid it always was (columns come from
 * `desktopGridClassName`; sizes and hover effects unchanged).
 *
 * Below 768px it becomes one horizontal, scroll-snapping row with the same
 * gutter rule as the home tour rows (first box on the page gutter, the last
 * box keeps the gutter on its right, hidden scrollbar), about one and a half
 * boxes in view. Motion, in the spirit of the postcard row:
 *  - entrance: boxes fade in one after another when the row scrolls into
 *    view (the shared `Reveal` adds the rise);
 *  - the box nearest the centre of the screen is raised (scale 1.03, stronger
 *    shadow) while the others sit at 0.97, following the scroll continuously
 *    (a `--focus` value 0..1 per box, written on scroll);
 *  - dots under the row show which box is active and scroll to a box.
 * With reduced motion nothing moves: no fade, no scaling (the dots and the
 * active shadow still follow the scroll, which is not motion).
 */
export function FeatureBoxRow({ items, label, desktopGridClassName, className }: FeatureBoxRowProps) {
  const rowRef = useRef<HTMLUListElement>(null);
  const frameRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false);
  const inView = useInView(rowRef, { once: true, amount: 0.3 });

  // Hide-before-entrance is switched on only after mount, only on mobile and
  // only without reduced motion — so server HTML, no-JS and desktop never
  // render the boxes invisible.
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !window.matchMedia?.(MOBILE_QUERY).matches) return;
    const frame = window.requestAnimationFrame(() => setArmed(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const measure = useCallback(() => {
    frameRef.current = null;
    const row = rowRef.current;
    if (!row) return;
    const children = Array.from(row.children) as HTMLElement[];
    if (!window.matchMedia?.(MOBILE_QUERY).matches) {
      for (const child of children) child.style.removeProperty('--focus');
      return;
    }
    const rowBox = row.getBoundingClientRect();
    const centre = rowBox.left + rowBox.width / 2;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    let best = 0;
    let bestFocus = -1;
    children.forEach((child, index) => {
      const box = child.getBoundingClientRect();
      const distance = Math.abs(box.left + box.width / 2 - centre);
      const focus = Math.max(0, 1 - distance / (box.width + gap));
      child.style.setProperty('--focus', focus.toFixed(3));
      if (focus > bestFocus) {
        bestFocus = focus;
        best = index;
      }
    });
    setActive((current) => (current === best ? current : best));
  }, []);

  const scheduleMeasure = useCallback(() => {
    if (frameRef.current === null) frameRef.current = window.requestAnimationFrame(measure);
  }, [measure]);

  useEffect(() => {
    measure();
    window.addEventListener('resize', scheduleMeasure);
    return () => {
      window.removeEventListener('resize', scheduleMeasure);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [measure, scheduleMeasure, items]);

  const scrollToBox = (index: number) => {
    const row = rowRef.current;
    const target = row?.children[index] as HTMLElement | undefined;
    if (!row || !target) return;
    const padLeft = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left: target.offsetLeft - padLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className={className}>
      <ul
        ref={rowRef}
        role="list"
        aria-label={label}
        onScroll={scheduleMeasure}
        className={`no-scrollbar -mx-4 flex list-none snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-8 pt-3 [-webkit-overflow-scrolling:touch] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:snap-none md:overflow-visible md:p-0 ${desktopGridClassName}`}
      >
        {items.map((item, index) => (
          <li
            key={item.key}
            data-testid="feature-box"
            style={{ '--stagger': `${index * 90}ms` } as CSSProperties}
            className={`w-[clamp(210px,60vw,260px)] flex-none snap-start transition-opacity duration-500 [transition-delay:var(--stagger)] md:w-auto ${
              armed && !inView ? 'max-md:opacity-0' : ''
            }`}
          >
            <Reveal delay={Math.min(index * 0.08, 0.32)} className="h-full">
              <div className="h-full rounded-3xl max-md:[box-shadow:0_calc(22px*var(--focus,0))_calc(44px*var(--focus,0))_-22px_rgba(127,18,22,calc(0.38*var(--focus,0)))] max-md:transition-[transform,box-shadow] max-md:duration-200 max-md:ease-out max-md:motion-safe:[transform:scale(calc(0.97+0.06*var(--focus,0)))]">
                <div className="group h-full rounded-3xl border border-stone-200/80 bg-redux-cream/60 p-6 text-center transition-all duration-400 hover:-translate-y-1.5 hover:border-redux-crimson/40 hover:bg-white hover:shadow-[0_25px_50px_-25px_rgba(127,18,22,0.35)]">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-redux-crimson-tint text-redux-crimson ring-1 ring-redux-crimson/15 transition-all duration-400 group-hover:bg-redux-crimson group-hover:text-white group-hover:ring-redux-crimson">
                    {item.icon}
                  </span>
                  <p className="mt-5 text-[15px] font-extrabold text-stone-900">{item.title}</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-redux-ink-mute">{item.description}</p>
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>

      <div className="flex justify-center gap-1 md:hidden">
        {items.map((item, index) => (
          <button
            key={item.key}
            type="button"
            aria-label={`Show ${item.title}`}
            aria-current={index === active ? 'true' : undefined}
            onClick={() => scrollToBox(index)}
            className="grid h-6 place-items-center rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson/50"
          >
            <span
              aria-hidden="true"
              className={`block h-2 rounded-full transition-all duration-300 motion-reduce:transition-none ${
                index === active ? 'w-6 bg-redux-crimson' : 'w-2 bg-stone-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
