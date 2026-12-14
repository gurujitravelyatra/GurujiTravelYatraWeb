'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { CrmItineraryDay, CrmTourRouteStop } from '@/server/crm/types';
import { firstDayForPlace, titleCasePlace } from '@/lib/tour-detail';

import { OPEN_ITINERARY_DAY_EVENT, itineraryDayId } from './ItineraryAccordion';

/** 1px tolerance for sub-pixel rounding (same as `useHorizontalOverflow`). */
const EDGE_TOLERANCE_PX = 1;

interface Edges {
  left: boolean;
  right: boolean;
}

/**
 * Round 10, section 1: the route strip under the tour header.
 *
 * Each stop of the CRM `route` is a chip (name in Title Case; the stored text
 * is unchanged) with a small "2N" badge when it has nights. A thin chevron
 * sits between chips; the first chip is labelled "Start" and the last "End",
 * also when both are the same city. The row scrolls sideways (touch and
 * trackpad) with proximity snap and a hidden scrollbar; a soft fade marks
 * the edge that has more chips, and on desktop small arrows appear only when
 * the row overflows. A chip whose place appears in an itinerary day title
 * scrolls to that day (and opens it).
 *
 * Nothing renders for an empty route (no lone "ROUTE" label).
 */
export function RouteStrip({ stops, days }: { stops: CrmTourRouteStop[]; days: CrmItineraryDay[] }) {
  const rowRef = useRef<HTMLOListElement>(null);
  const frame = useRef(0);
  const [edges, setEdges] = useState<Edges>({ left: false, right: false });

  const measure = useCallback(() => {
    frame.current = 0;
    const row = rowRef.current;
    if (!row) return;
    const max = row.scrollWidth - row.clientWidth;
    const next = { left: row.scrollLeft > EDGE_TOLERANCE_PX, right: max - row.scrollLeft > EDGE_TOLERANCE_PX };
    setEdges((current) => (current.left === next.left && current.right === next.right ? current : next));
  }, []);

  const schedule = useCallback(() => {
    if (frame.current === 0) frame.current = requestAnimationFrame(measure);
  }, [measure]);

  useEffect(() => {
    measure();
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('resize', schedule);
      if (frame.current !== 0) cancelAnimationFrame(frame.current);
    };
  }, [measure, schedule]);

  if (stops.length === 0) return null;

  const scrollByView = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };

  const goToDay = (day: number) => {
    window.dispatchEvent(new CustomEvent(OPEN_ITINERARY_DAY_EVENT, { detail: day }));
    const target = document.getElementById(itineraryDayId(day));
    if (!target) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  const overflow = edges.left || edges.right;
  const mask = edges.left && edges.right ? 'route-fade-both' : edges.left ? 'route-fade-left' : edges.right ? 'route-fade-right' : '';
  const last = stops.length - 1;

  return (
    <div className="mt-8 flex items-center gap-2 border-t border-gray-100 pt-6" data-testid="tour-route" data-overflow={overflow ? '' : undefined}>
      <span className="hidden shrink-0 text-xs font-bold uppercase tracking-[0.18em] text-redux-ink-mute sm:block sm:self-end sm:pb-2.5 sm:pr-2">Route</span>
      {overflow && (
        <button
          type="button"
          aria-label="Scroll route left"
          onClick={() => scrollByView(-1)}
          disabled={!edges.left}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-redux-ink-soft transition-colors hover:border-redux-crimson hover:text-redux-crimson disabled:opacity-40 lg:flex lg:self-end"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
      )}
      <ol
        ref={rowRef}
        aria-label="Route"
        onScroll={schedule}
        className={`no-scrollbar flex min-w-0 flex-1 snap-x snap-proximity items-end gap-1 overflow-x-auto overscroll-x-contain pb-1 ${mask}`}
        data-testid="route-row"
      >
        {stops.map((stop, index) => {
          const name = titleCasePlace(stop.place);
          const label = stops.length > 1 && index === 0 ? 'Start' : stops.length > 1 && index === last ? 'End' : null;
          const isEnd = label !== null;
          const day = firstDayForPlace(days, stop.place);
          const chipClass = `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold ${
            isEnd ? 'border-transparent bg-redux-crimson-tint text-redux-crimson-dark' : 'border-gray-200 bg-white text-redux-ink-soft'
          }`;
          const content = (
            <>
              {name}
              {stop.nights !== null && stop.nights > 0 && (
                <span className="rounded-full bg-redux-crimson px-1.5 py-px text-[11px] font-bold leading-4 text-white" aria-label={`${stop.nights} ${stop.nights === 1 ? 'night' : 'nights'}`} data-testid="route-nights">
                  {stop.nights}N
                </span>
              )}
            </>
          );
          return (
            <li key={`${stop.place}-${index}`} className="flex shrink-0 snap-start items-end" data-testid="route-stop">
              {index > 0 && <ChevronRight size={14} aria-hidden="true" className="mx-0.5 mb-2.5 text-gray-400" />}
              <span className="flex flex-col items-start gap-1">
                <span className={`pl-1 text-[10px] font-bold uppercase leading-none tracking-[0.14em] ${label ? 'text-redux-ink-mute' : 'invisible'}`} aria-hidden={label ? undefined : true}>
                  {label ?? 'Stop'}
                </span>
                {day !== null ? (
                  <button
                    type="button"
                    onClick={() => goToDay(day)}
                    className={`${chipClass} transition-colors hover:border-redux-crimson hover:text-redux-crimson focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redux-crimson`}
                    aria-label={`${label ? `${label}: ` : ''}${name}${stop.nights ? `, ${stop.nights} ${stop.nights === 1 ? 'night' : 'nights'}` : ''}. Go to day ${day} of the itinerary`}
                  >
                    {content}
                  </button>
                ) : (
                  <span className={chipClass}>
                    {label && <span className="sr-only">{label}: </span>}
                    {content}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {overflow && (
        <button
          type="button"
          aria-label="Scroll route right"
          onClick={() => scrollByView(1)}
          disabled={!edges.right}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-redux-ink-soft transition-colors hover:border-redux-crimson hover:text-redux-crimson disabled:opacity-40 lg:flex lg:self-end"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
