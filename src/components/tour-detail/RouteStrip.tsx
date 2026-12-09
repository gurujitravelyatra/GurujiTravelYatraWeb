import { ChevronRight } from 'lucide-react';

import type { CrmTourRouteStop } from '@/server/crm/types';

/**
 * Round 8 (reference, measured 2026-12-10): the route row under the tour
 * header. A grey "ROUTE" label (sm and up), then the stops as small pills
 * with a grey chevron between them; the first and last pill in the light red
 * tint. One line that swipes sideways on phones.
 *
 * The stops are ONLY the CRM's `route` field (see `routeStops()`), never
 * places, the departure city or itinerary text. Nothing renders with fewer
 * than two stops.
 *
 * Deviations from the reference classes, for contrast (WCAG AA, as Round 7):
 * the label is `redux-ink-mute` (the reference's gray-400 is 2.5:1 on cream)
 * and red text on the tint is `redux-crimson-dark` (our red is 4.41:1 there).
 */
export function RouteStrip({ stops }: { stops: CrmTourRouteStop[] }) {
  if (stops.length < 2) return null;
  return (
    <div className="mt-8 flex items-center gap-3 border-t border-gray-100 pt-6" data-testid="tour-route">
      <span className="hidden shrink-0 text-xs font-bold uppercase tracking-[0.18em] text-redux-ink-mute sm:block">Route</span>
      <ol aria-label="Route" className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-sm font-semibold text-gray-600">
        {stops.map((stop, index) => {
          const end = index === 0 || index === stops.length - 1;
          return (
            <li key={`${stop.place}-${index}`} className="flex shrink-0 items-center">
              {index > 0 && <ChevronRight size={14} aria-hidden="true" className="mr-1 text-gray-400" />}
              <span className={`whitespace-nowrap rounded-full px-3 py-1 ${end ? 'bg-redux-crimson-tint text-redux-crimson-dark' : ''}`}>{stop.place}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
