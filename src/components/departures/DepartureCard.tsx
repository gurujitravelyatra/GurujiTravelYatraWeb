import Link from 'next/link';
import { Clock, MapPin } from 'lucide-react';

import { dateParts, nightsDays, type UpcomingDeparture } from '@/lib/departures';
import { formatCrmPrice } from '@/lib/rupees';
import { cn } from '@/lib/utils';
import { PhotoPlaceholder } from '@/components/ui/photo-placeholder';

import { SeatStatusPill } from './DepartureBits';

const CARD_IMAGE_SIZES = '(min-width: 1280px) 320px, (min-width: 768px) 45vw, 280px';
const CARD_IMAGE_WIDTHS = [400, 640, 960] as const;

/**
 * Round 10, section 2: one departure date as a card, in the home tour card's
 * style (same radius, border, shadow and hover lift). A date block on the
 * photo, then the tour name, "7N / 8D · place", "From ₹12,500 / person", the
 * CRM note on one line, and a status pill ("Few seats left" / "Sold out").
 *
 * The card links to the tour page's departures block. A sold-out date is
 * greyed and is not a link (nothing to enquire about).
 */
export function DepartureCard({ departure, priority = false }: { departure: UpcomingDeparture; priority?: boolean }) {
  const parts = dateParts(departure.date);
  const price = formatCrmPrice(departure.price);
  const soldOut = departure.status === 'sold-out';
  const className = cn(
    'group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-white shadow-[0_20px_50px_-30px_rgba(28,25,23,0.25)]',
    soldOut ? 'opacity-60 grayscale' : 'transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_35px_70px_-30px_rgba(127,18,22,0.45)]'
  );

  const body = (
    <>
      <span className="relative block aspect-[39/20] overflow-hidden md:aspect-auto md:h-44">
        <PhotoPlaceholder
          photoKey={departure.name}
          imageUrl={departure.coverImageUrl}
          alt={departure.coverImageAlt}
          priority={priority}
          sizes={CARD_IMAGE_SIZES}
          widths={CARD_IMAGE_WIDTHS}
          className={cn('h-full w-full', !soldOut && 'transition-transform duration-700 ease-out group-hover:scale-[1.06]')}
        />
        {parts && (
          <span className="absolute left-3 top-3 flex min-w-[56px] flex-col items-center rounded-2xl bg-white px-2.5 py-1.5 text-center shadow-lg" data-testid="departure-date-block">
            <span className="text-[11px] font-bold uppercase leading-tight tracking-wide text-redux-crimson">{parts.weekday}</span>
            <span className="font-redux-display text-[28px] font-semibold leading-none text-stone-900 tabular-nums">{parts.day}</span>
            <span className="text-[11px] font-bold uppercase leading-tight tracking-wide text-redux-ink-mute">{parts.month}</span>
          </span>
        )}
        <SeatStatusPill status={departure.status} className="absolute bottom-3 right-3 shadow-lg" />
      </span>
      <span className="flex flex-1 flex-col p-4 sm:p-5">
        <span className="line-clamp-2 font-marketing text-lg font-bold leading-snug text-stone-900 transition-colors duration-300 group-hover:text-redux-crimson">
          {departure.name}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-marketing text-[13px] text-redux-ink-mute">
          <span className="flex items-center gap-1.5">
            <Clock size={14} aria-hidden="true" className="text-redux-crimson" />
            {nightsDays(departure.durationNights, departure.durationDays)}
          </span>
          {departure.primaryPlace && (
            <span className="flex items-center gap-1.5">
              <MapPin size={14} aria-hidden="true" className="text-redux-crimson" />
              {departure.primaryPlace}
            </span>
          )}
        </span>
        {departure.note && (
          <span className="mt-2 truncate font-marketing text-[13px] text-redux-ink-soft" title={departure.note} data-testid="departure-note">
            {departure.note}
          </span>
        )}
        <span className="mt-auto border-t border-stone-100 pt-3 font-marketing text-sm text-redux-ink-mute">
          {price ? (
            <>
              From <span className="text-lg font-bold text-redux-crimson">{price}</span> / person
            </>
          ) : (
            'Price on request'
          )}
        </span>
      </span>
    </>
  );

  if (soldOut) {
    return (
      <div className={className} data-testid="departure-card" data-sold-out="">
        {body}
      </div>
    );
  }
  return (
    <Link href={`/tour-packages/${departure.slug}#departures`} className={className} data-testid="departure-card">
      {body}
    </Link>
  );
}
