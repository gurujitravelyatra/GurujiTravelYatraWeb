import { ChevronRight } from 'lucide-react';

/**
 * Round 7, Part C: the route row (Emergent reference, measured): a grey
 * "ROUTE" label, then the stops as small pills with a chevron between them,
 * the first and last in red tint. One line; scrolls sideways on phones.
 *
 * The stops are the tour's departure city (when the CRM has one) and its
 * places, in the CRM's order. Nothing renders with fewer than two stops.
 */
export function RouteStrip({ stops }: { stops: string[] }) {
  if (stops.length < 2) return null;
  return (
    <div className="flex items-center gap-4 border-t border-stone-200 py-4" data-testid="tour-route">
      <span className="hidden flex-none text-xs font-bold uppercase tracking-[0.18em] text-redux-ink-mute sm:block">Route</span>
      <ol aria-label="Route" className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-sm font-semibold text-redux-ink-soft">
        {stops.map((stop, index) => {
          const end = index === 0 || index === stops.length - 1;
          return (
            <li key={`${stop}-${index}`} className="flex flex-none items-center gap-1">
              {index > 0 && <ChevronRight size={14} aria-hidden="true" className="text-stone-400" />}
              <span className={`whitespace-nowrap rounded-full px-3 py-1 ${end ? 'bg-redux-crimson-tint text-redux-crimson-dark' : ''}`}>{stop}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
