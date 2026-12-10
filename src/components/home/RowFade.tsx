'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** The whole row's one entrance: a quick fade, never longer than this. */
export const ROW_FADE_MS = 300;

export interface RowFadeProps {
  children: ReactNode;
  className?: string;
}

/**
 * Round 9, Part 1 — the ONE entrance a horizontal row gets: the whole row
 * fades in once (300ms) as it scrolls into view vertically. The cards inside
 * never animate on their own, so swiping sideways shows them already in
 * place (the old per-card rise made a fast swipe feel slow).
 *
 * Hidden-before-entrance is only switched on after mount, only when the row
 * is still below the fold and only without reduced motion — so server HTML,
 * no-JS, tests and anything already on screen are never rendered invisible.
 * One IntersectionObserver, no scroll listener.
 */
export function RowFade({ children, className }: RowFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'static' | 'pending' | 'in'>('static');

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (node.getBoundingClientRect().top < window.innerHeight) return;

    setState('pending');
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState('in');
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-row-fade={state}
      className={className}
      style={
        state === 'static'
          ? undefined
          : {
              opacity: state === 'in' ? 1 : 0,
              transition: `opacity ${ROW_FADE_MS}ms ease-out`,
            }
      }
    >
      {children}
    </div>
  );
}
