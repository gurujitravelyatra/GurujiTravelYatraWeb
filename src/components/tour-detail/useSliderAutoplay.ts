'use client';

import { useEffect, type RefObject } from 'react';

/** Round 9, Part 3: the phone photo slider moves on by itself this often. */
export const SLIDER_AUTOPLAY_MS = 4000;
/** One slide takes this long. */
export const SLIDER_SLIDE_MS = 500;
/** After the visitor lets go of the slider, it waits this long before moving again. */
export const SLIDER_RESUME_MS = 6000;

/** Below md only: the desktop grid has no slider. */
const MOBILE_QUERY = '(max-width: 767.98px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * Round 9, Part 3 — autoplay for the tour page's phone photo slider.
 *
 *  - every 4s it slides one photo on (500ms), looping from the last photo
 *    back to the first;
 *  - a touch stops it at once (and stops a slide in progress); it starts
 *    again 6s after the finger lifts;
 *  - it is paused while the slider is off-screen (IntersectionObserver),
 *    the tab is hidden, the all-photos view is open (`paused`), or the
 *    screen is md and up;
 *  - never with prefers-reduced-motion.
 * The counter keeps working from the slider's own scroll events; snapping
 * is switched off only for the length of a slide (each programmatic step
 * would otherwise re-snap) and handed back after.
 */
export function useSliderAutoplay(sliderRef: RefObject<HTMLElement | null>, count: number, paused: boolean) {
  useEffect(() => {
    const row = sliderRef.current;
    if (!row || count < 2 || paused || typeof window.matchMedia !== 'function') return;

    const mobile = window.matchMedia(MOBILE_QUERY);
    const reduced = window.matchMedia(REDUCED_MOTION_QUERY);
    let timer: number | undefined;
    let frame: number | undefined;
    let touching = false;
    let inView = true;

    const canRun = () => mobile.matches && !reduced.matches && !touching && inView && document.visibilityState === 'visible';

    const stopSlide = () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = undefined;
      row.style.scrollSnapType = '';
    };
    const clear = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const schedule = (ms: number) => {
      clear();
      if (canRun()) timer = window.setTimeout(advance, ms);
    };

    function advance() {
      timer = undefined;
      if (!canRun() || row!.clientWidth === 0) return;
      const width = row!.clientWidth;
      const current = Math.round(row!.scrollLeft / width);
      const next = (current + 1) % count;
      const from = row!.scrollLeft;
      const to = next * width;
      row!.style.scrollSnapType = 'none';
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / SLIDER_SLIDE_MS);
        row!.scrollLeft = from + (to - from) * easeInOut(t);
        if (t < 1) frame = window.requestAnimationFrame(step);
        else stopSlide();
      };
      frame = window.requestAnimationFrame(step);
      schedule(SLIDER_AUTOPLAY_MS);
    }

    const onTouchStart = () => {
      touching = true;
      clear();
      stopSlide();
    };
    const onTouchEnd = () => {
      touching = false;
      schedule(SLIDER_RESUME_MS);
    };
    // Touch is handled by the touch events (a touch pointer is cancelled as soon as the browser takes over the swipe).
    const onPointerDown = (event: PointerEvent) => event.pointerType !== 'touch' && onTouchStart();
    const onPointerUp = (event: PointerEvent) => event.pointerType !== 'touch' && onTouchEnd();
    const onChange = () => (canRun() ? schedule(SLIDER_AUTOPLAY_MS) : (clear(), stopSlide()));

    row.addEventListener('touchstart', onTouchStart, { passive: true });
    row.addEventListener('touchend', onTouchEnd, { passive: true });
    row.addEventListener('touchcancel', onTouchEnd, { passive: true });
    row.addEventListener('pointerdown', onPointerDown);
    row.addEventListener('pointerup', onPointerUp);
    row.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('visibilitychange', onChange);
    mobile.addEventListener?.('change', onChange);
    reduced.addEventListener?.('change', onChange);

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry) return;
          inView = entry.isIntersecting;
          onChange();
        },
        { threshold: 0.5 }
      );
      observer.observe(row);
    }

    schedule(SLIDER_AUTOPLAY_MS);

    return () => {
      clear();
      stopSlide();
      observer?.disconnect();
      row.removeEventListener('touchstart', onTouchStart);
      row.removeEventListener('touchend', onTouchEnd);
      row.removeEventListener('touchcancel', onTouchEnd);
      row.removeEventListener('pointerdown', onPointerDown);
      row.removeEventListener('pointerup', onPointerUp);
      row.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('visibilitychange', onChange);
      mobile.removeEventListener?.('change', onChange);
      reduced.removeEventListener?.('change', onChange);
    };
  }, [sliderRef, count, paused]);
}
