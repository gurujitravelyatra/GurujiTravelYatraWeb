'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

/** Sub-pixel rounding otherwise reports a 1px "overflow" on a row that visibly fits. */
const EDGE_TOLERANCE_PX = 2;
/** Mouse movement below this is a click, not a drag. */
const DRAG_THRESHOLD_PX = 6;

export interface RailEdges {
  /** The row measurably overflows (never decided from an item count — how many fit depends on the viewport). */
  overflow: boolean;
  atStart: boolean;
  atEnd: boolean;
}

/**
 * The mechanics of one horizontal scroll row — the tour rows (Round 3,
 * Parts 1 / 1b) and the Reviews row (Round 5, Part 6) share this, so the
 * arrows, keyboard, mouse drag and snap behave identically:
 *  - `edges` says whether the row overflows and where it is scrolled to
 *    (the arrows only exist while it overflows);
 *  - `scrollByView(±1)` moves one full view (previous / next arrows);
 *  - the left / right arrow keys move one item (the list itself takes focus);
 *  - a mouse can click-and-drag (touch and trackpads scroll natively); the
 *    click that ends a drag never follows a link, and the row glides to the
 *    nearest item edge before snapping takes over again.
 *
 * `deps` re-measures when the row's content changes.
 */
export function useHorizontalRail<T extends HTMLElement>(deps: readonly unknown[] = []) {
  const rowRef = useRef<T>(null);
  const dragRef = useRef<{ startX: number; startLeft: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const settleTimerRef = useRef<number | null>(null);
  const [edges, setEdges] = useState<RailEdges>({ overflow: false, atStart: true, atEnd: true });
  const [dragging, setDragging] = useState(false);

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const max = row.scrollWidth - row.clientWidth;
    const next = {
      overflow: max > EDGE_TOLERANCE_PX,
      atStart: row.scrollLeft <= EDGE_TOLERANCE_PX,
      atEnd: row.scrollLeft >= max - EDGE_TOLERANCE_PX,
    };
    setEdges((prev) =>
      prev.overflow === next.overflow && prev.atStart === next.atStart && prev.atEnd === next.atEnd ? prev : next
    );
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-measure whenever the caller's content changes
  }, [measure, ...deps]);

  /** Width of one full view (the visible items + one gap) and of one item + gap. */
  const metrics = () => {
    const row = rowRef.current;
    if (!row) return { view: 0, card: 0, padLeft: 0 };
    const style = getComputedStyle(row);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;
    const gap = parseFloat(style.columnGap) || 0;
    const first = row.firstElementChild as HTMLElement | null;
    return {
      view: row.clientWidth - padLeft - padRight + gap,
      card: (first?.getBoundingClientRect().width ?? 0) + gap,
      padLeft,
    };
  };

  const scrollByAmount = (amount: number) => {
    rowRef.current?.scrollBy({ left: amount, behavior: 'smooth' });
  };

  const scrollByView = (direction: -1 | 1) => scrollByAmount(direction * metrics().view);

  const onKeyDown = (event: KeyboardEvent<T>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    scrollByAmount((event.key === 'ArrowRight' ? 1 : -1) * metrics().card);
  };

  const onPointerDown = (event: PointerEvent<T>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !rowRef.current) return;
    dragRef.current = { startX: event.clientX, startLeft: rowRef.current.scrollLeft, moved: false };
  };

  const onPointerMove = (event: PointerEvent<T>) => {
    const drag = dragRef.current;
    const row = rowRef.current;
    if (!drag || !row) return;
    const delta = event.clientX - drag.startX;
    if (!drag.moved) {
      if (Math.abs(delta) < DRAG_THRESHOLD_PX) return;
      drag.moved = true;
      setDragging(true);
      row.setPointerCapture?.(event.pointerId);
    }
    row.scrollLeft = drag.startLeft - delta;
  };

  const endDrag = () => {
    const drag = dragRef.current;
    const row = rowRef.current;
    dragRef.current = null;
    if (!drag?.moved || !row) return;
    // The click that ends a drag must not follow the item's link.
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
    // Snapping is off while dragging (it would fight the pointer); glide to the
    // nearest item edge first, then hand control back to scroll-snap.
    const { padLeft } = metrics();
    const max = row.scrollWidth - row.clientWidth;
    let target = 0;
    let best = Number.POSITIVE_INFINITY;
    for (const child of Array.from(row.children) as HTMLElement[]) {
      const left = Math.min(child.offsetLeft - padLeft, max);
      const distance = Math.abs(left - row.scrollLeft);
      if (distance < best) {
        best = distance;
        target = left;
      }
    }
    row.scrollTo({ left: target, behavior: 'smooth' });
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => setDragging(false), 450);
  };

  /** Spread onto the scrolling element. */
  const rowProps = {
    ref: rowRef,
    tabIndex: 0,
    'data-dragging': dragging || undefined,
    onScroll: measure,
    onKeyDown,
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onDragStart: (event: { preventDefault: () => void }) => event.preventDefault(),
    onClickCapture: (event: { preventDefault: () => void; stopPropagation: () => void }) => {
      if (!suppressClickRef.current) return;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return { edges, scrollByView, rowProps };
}

/** The round white previous / next buttons both kinds of row use. */
export const RAIL_ARROW_CLASS =
  'grid h-11 w-11 flex-none place-items-center rounded-full border border-stone-200/80 bg-white text-redux-crimson shadow-[0_10px_25px_-12px_rgba(28,25,23,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:border-redux-crimson/40 disabled:pointer-events-none disabled:opacity-35';
