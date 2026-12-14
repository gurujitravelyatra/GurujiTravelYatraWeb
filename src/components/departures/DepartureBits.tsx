'use client';

import { useModal } from '@/components/modals/modal-context';
import { formatDepartureDate } from '@/components/home/PopularDestinationCard';
import type { SeatStatus } from '@/lib/departures';
import { cn } from '@/lib/utils';

/** Round 10: "Few seats left" / "Sold out"; nothing for any other state. */
export function SeatStatusPill({ status, className }: { status: SeatStatus; className?: string }) {
  if (!status) return null;
  return (
    <span
      data-testid="seat-status"
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-none',
        status === 'sold-out' ? 'bg-stone-700 text-white' : 'bg-amber-100 text-amber-900',
        className
      )}
    >
      {status === 'sold-out' ? 'Sold out' : 'Few seats left'}
    </span>
  );
}

/** Round 10: opens the enquiry popup with the tour and this date filled in. Not rendered for a sold-out date. */
export function DepartureEnquireButton({ tourName, tourSlug, date, className }: { tourName: string; tourSlug: string; date: string; className?: string }) {
  const { openDepartureEnquiry } = useModal();
  const dateLabel = formatDepartureDate(date);
  return (
    <button
      type="button"
      onClick={() => openDepartureEnquiry({ tourName, tourSlug, date, dateLabel })}
      aria-label={`Enquire about ${tourName} on ${dateLabel}`}
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-redux-crimson px-4 py-2 text-[13px] font-bold text-white transition-colors duration-300 hover:bg-redux-crimson-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2',
        className
      )}
    >
      Enquire
    </button>
  );
}
