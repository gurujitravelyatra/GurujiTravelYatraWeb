'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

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
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** Round 10, section 4: the phone row drifts left at about 30px per second. */
export const MARQUEE_SPEED_PX_S = 30;
/** Round 10: after a touch or a manual swipe, the drift resumes 3s after the finger lifts. */
export const MARQUEE_RESUME_MS = 3000;

function matches(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
}

/**
 * Round 4 (2026-11-18), Parts 4 and 10c — the cream "feature box" grid of the
 * home page's "Why Travel With GTY?" section, shared with the
 * "Why Plan With Guruji" section on /customize-tours.
 *
 * From 768px up it is exactly the grid it always was (columns come from
 * `desktopGridClassName`; sizes and hover effects unchanged).
 *
 * Round 10, section 4 — below 768px: no dots any more. The row drifts left
 * slowly and continuously (about 30px/s), looping seamlessly: the boxes are
 * rendered twice (the copies are `aria-hidden` and hidden from 768px up)
 * and the scroll position wraps by one set's width. It pauses while a finger
 * is on it, while the tab is hidden and while the row is off screen; the
 * visitor can still swipe by hand, and the drift resumes 3s after they let
 * go. With prefers-reduced-motion there is no drift and no copies: a normal
 * swipe row with snap.
 */
export function FeatureBoxRow({ items, label, desktopGridClassName, className }: FeatureBoxRowProps) {
  const rowRef = useRef<HTMLUListElement>(null);
  // Copies render on the server too (hidden off to the right); removed after mount when the drift is not allowed.
  const [marquee, setMarquee] = useState(true);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const allowed = () => matches(MOBILE_QUERY) && !matches(REDUCED_MOTION_QUERY);
    let enabled = allowed();
    setMarquee(enabled);

    let frame = 0;
    let last = 0;
    let position = row.scrollLeft;
    let touching = false;
    let resumeAt = 0;
    let visible = true;
    let resumeTimer: ReturnType<typeof setTimeout> | undefined;

    /** The width of one set of boxes: from the first box to the first copy. */
    const loopWidth = () => {
      const first = row.children[0] as HTMLElement | undefined;
      const copy = row.children[items.length] as HTMLElement | undefined;
      return first && copy ? copy.offsetLeft - first.offsetLeft : 0;
    };

    const running = () => enabled && visible && !touching && !document.hidden && performance.now() >= resumeAt;

    const step = (now: number) => {
      frame = 0;
      if (!running()) {
        last = 0;
        return;
      }
      if (last === 0) position = row.scrollLeft;
      const dt = last === 0 ? 0 : Math.min(now - last, 100);
      last = now;
      const width = loopWidth();
      position += (MARQUEE_SPEED_PX_S * dt) / 1000;
      if (width > 0 && position >= width) position -= width;
      row.scrollLeft = position;
      frame = requestAnimationFrame(step);
    };
    const kick = () => {
      if (frame === 0 && running()) frame = requestAnimationFrame(step);
    };
    const halt = () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };

    const onTouchStart = () => {
      touching = true;
      if (resumeTimer) clearTimeout(resumeTimer);
      halt();
    };
    const onTouchEnd = () => {
      touching = false;
      resumeAt = performance.now() + MARQUEE_RESUME_MS;
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(kick, MARQUEE_RESUME_MS);
    };
    // A manual swipe past the copies wraps back, so the row never runs out.
    const onScroll = () => {
      if (frame !== 0) return;
      const width = loopWidth();
      if (enabled && width > 0 && row.scrollLeft >= width) row.scrollLeft -= width;
    };
    const onVisibility = () => (document.hidden ? halt() : kick());
    const onResize = () => {
      const next = allowed();
      if (next !== enabled) {
        enabled = next;
        if (!enabled) halt();
        else kick();
      }
    };

    row.addEventListener('touchstart', onTouchStart, { passive: true });
    row.addEventListener('touchend', onTouchEnd, { passive: true });
    row.addEventListener('touchcancel', onTouchEnd, { passive: true });
    row.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) kick();
        else halt();
      });
      observer.observe(row);
    }
    kick();

    return () => {
      halt();
      if (resumeTimer) clearTimeout(resumeTimer);
      row.removeEventListener('touchstart', onTouchStart);
      row.removeEventListener('touchend', onTouchEnd);
      row.removeEventListener('touchcancel', onTouchEnd);
      row.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [items.length, marquee]);

  const renderBox = (item: FeatureBox, copy: boolean) => (
    <li
      key={copy ? `${item.key}-copy` : item.key}
      data-testid={copy ? 'feature-box-copy' : 'feature-box'}
      aria-hidden={copy ? true : undefined}
      className={`w-[clamp(210px,60vw,260px)] flex-none md:w-auto ${copy ? 'md:hidden' : ''} ${marquee ? '' : 'snap-start'}`}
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
  );

  return (
    <RowFade className={className}>
      <ul
        ref={rowRef}
        role="list"
        aria-label={label}
        data-marquee={marquee ? '' : undefined}
        className={`no-scrollbar -mx-4 flex list-none gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-8 pt-3 [-webkit-overflow-scrolling:touch] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:snap-none md:overflow-visible md:p-0 ${marquee ? '' : 'snap-x snap-proximity'} ${desktopGridClassName}`}
      >
        {items.map((item) => renderBox(item, false))}
        {marquee && items.map((item) => renderBox(item, true))}
      </ul>
    </RowFade>
  );
}
