'use client';

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { RowFade } from './RowFade';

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
 * boxes in view. Dots under the row show which box is active (measured at
 * most once per animation frame while scrolling) and scroll to a box.
 *
 * Round 9, Part 1: the per-box entrance and the scale/shadow that followed
 * the scroll position are gone, so a swipe shows the boxes already in place.
 * The row fades in once as a whole (`RowFade`); hover lift stays on desktop.
 */
export function FeatureBoxRow({ items, label, desktopGridClassName, className }: FeatureBoxRowProps) {
  const rowRef = useRef<HTMLUListElement>(null);
  const frameRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const measure = useCallback(() => {
    frameRef.current = null;
    const row = rowRef.current;
    if (!row) return;
    const children = Array.from(row.children) as HTMLElement[];
    if (!window.matchMedia?.(MOBILE_QUERY).matches) return;
    const rowBox = row.getBoundingClientRect();
    const centre = rowBox.left + rowBox.width / 2;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    let best = 0;
    let bestFocus = -1;
    children.forEach((child, index) => {
      const box = child.getBoundingClientRect();
      const distance = Math.abs(box.left + box.width / 2 - centre);
      const focus = Math.max(0, 1 - distance / (box.width + gap));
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
    <RowFade className={className}>
      <ul
        ref={rowRef}
        role="list"
        aria-label={label}
        onScroll={scheduleMeasure}
        className={`no-scrollbar -mx-4 flex list-none snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-8 pt-3 [-webkit-overflow-scrolling:touch] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:snap-none md:overflow-visible md:p-0 ${desktopGridClassName}`}
      >
        {items.map((item) => (
          <li
            key={item.key}
            data-testid="feature-box"
            className="w-[clamp(210px,60vw,260px)] flex-none snap-start md:w-auto"
          >
            <div className="h-full rounded-3xl">
                <div className="group h-full rounded-3xl border border-stone-200/80 bg-redux-cream/60 p-6 text-center transition-all duration-400 hover:-translate-y-1.5 hover:border-redux-crimson/40 hover:bg-white hover:shadow-[0_25px_50px_-25px_rgba(127,18,22,0.35)]">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-redux-crimson-tint text-redux-crimson ring-1 ring-redux-crimson/15 transition-all duration-400 group-hover:bg-redux-crimson group-hover:text-white group-hover:ring-redux-crimson">
                    {item.icon}
                  </span>
                  <p className="mt-5 text-[15px] font-extrabold text-stone-900">{item.title}</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-redux-ink-mute">{item.description}</p>
                </div>
            </div>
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
    </RowFade>
  );
}
