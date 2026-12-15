'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { animate } from 'framer-motion';

import { parseCountableStat } from '@/lib/count-up-stat';

/** Round 10, section 3: the count takes about 1.2s, ease-out (the earlier 1.8s + 1s delay felt late). */
export const COUNT_UP_DURATION_S = 1.2;
/** Round 10: counting starts once 15% of the box is on screen, ignoring the bottom 10% of the viewport. */
export const COUNT_UP_THRESHOLD = 0.15;
export const COUNT_UP_ROOT_MARGIN = '0px 0px -10% 0px';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Round 10, section 3: true from the moment 15% of the box is visible
 * (IntersectionObserver, threshold 0.15, rootMargin "0px 0px -10% 0px"),
 * once per page view. A box already on screen at load or reload reports
 * straight after hydration (the observer's first callback). Without
 * IntersectionObserver it is true at once.
 */
export function useCountUpTrigger(ref: RefObject<Element | null>): boolean {
  const [start, setStart] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      const frame = requestAnimationFrame(() => setStart(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStart(true);
          observer.disconnect();
        }
      },
      { threshold: COUNT_UP_THRESHOLD, rootMargin: COUNT_UP_ROOT_MARGIN }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return start;
}

export interface CountUpStatProps {
  /** The exact CRM stat string ("10,000+"), rendered as is on the server and when the count ends. */
  value: string;
  /** Per-card stagger in seconds (0, 0.12, 0.24). */
  stagger: number;
  /** Shared trigger from `useCountUpTrigger` on the stats box. */
  start: boolean;
  /** Applied to the trailing suffix only ("+" in red). */
  suffixClassName?: string;
  /** Count length in seconds; defaults to COUNT_UP_DURATION_S (the "journey so far" card uses the reference's 1.8s). */
  durationS?: number;
}

/**
 * Counts a CRM stat up from 0 and settles on the EXACT CRM string.
 *
 * Round 10, section 3:
 *  - the server HTML holds the final number (SEO, no-JS);
 *  - after hydration the number switches to 0 and counts up when the box
 *    triggers (about 1.2s, ease-out), once per page view;
 *  - no layout shift: the final string stays in the layout (transparent while
 *    counting, and still what screen readers read) and the counting digits
 *    sit on top of it in the same grid cell, with tabular numbers;
 *  - number and "+" never break apart (one inline grid, `white-space: nowrap`);
 *  - with prefers-reduced-motion the final number simply stays.
 */
export function CountUpStat({ value, stagger, start, suffixClassName, durationS = COUNT_UP_DURATION_S }: CountUpStatProps) {
  // Memoised on the primitive `value`: a fresh object every render would restart the effect below on every tick.
  const parsed = useMemo(() => parseCountableStat(value), [value]);
  const [counting, setCounting] = useState<string | null>(null);
  const doneRef = useRef(false);

  // After hydration (never during it, so server and client markup match): show 0 until the box triggers.
  useEffect(() => {
    if (!parsed || doneRef.current || prefersReducedMotion()) return;
    const frame = requestAnimationFrame(() => {
      if (!doneRef.current) setCounting('0');
    });
    return () => cancelAnimationFrame(frame);
  }, [parsed]);

  useEffect(() => {
    if (!start || !parsed || doneRef.current || prefersReducedMotion()) return;
    doneRef.current = true;
    const controls = animate(0, parsed.target, {
      duration: durationS,
      delay: stagger,
      ease: 'easeOut',
      onUpdate: (latest) => setCounting(Math.round(latest).toLocaleString('en-IN')),
      onComplete: () => setCounting(null),
    });
    return () => {
      // Stopped before the end (unmount, or React's dev double-run): allow a fresh start.
      controls.stop();
      doneRef.current = false;
    };
  }, [start, parsed, stagger, durationS]);

  if (!parsed) return <span className="whitespace-nowrap">{value}</span>;

  const suffix = parsed.suffix && <span className={suffixClassName}>{parsed.suffix}</span>;
  return (
    <span className="inline-grid whitespace-nowrap tabular-nums" data-testid="count-up">
      <span className={`[grid-area:1/1] ${counting !== null ? 'opacity-0' : ''}`}>
        {parsed.rawDigits}
        {suffix}
      </span>
      {counting !== null && (
        <span aria-hidden="true" className="[grid-area:1/1] text-left" data-testid="count-up-live">
          {counting}
          {suffix}
        </span>
      )}
    </span>
  );
}
