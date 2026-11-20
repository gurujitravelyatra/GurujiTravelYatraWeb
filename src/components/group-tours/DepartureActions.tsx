'use client';

import type { CrmDeparturesTourCard } from '@/server/crm/types';
import { useModal } from '@/components/modals/modal-context';

export interface DepartureActionsProps {
  departure: CrmDeparturesTourCard;
}

/**
 * Round 4 (2026-11-18), Part 9 — /group-tours now shows the home page's tour
 * card, which is one whole-card link (no buttons may sit inside it). The old
 * departure card's two actions are kept here, UNDER the card, because nothing
 * else on the site offers them: "Reserve a Seat" (the group-tour reservation
 * form for this exact date; hidden when sold out, like before) and the
 * brochure request.
 */
export function DepartureActions({ departure }: DepartureActionsProps) {
  const { openGroupReservation, openBrochure } = useModal();
  const soldOut = departure.nextDeparture ? departure.nextDeparture.seatsLeft <= 0 : false;

  // Round 5, Part 5e: in the narrower mobile row card the two buttons stack instead of wrapping their labels.
  return (
    <div className="mt-3 flex gap-2 max-md:flex-col">
      {!soldOut && (
        <button
          type="button"
          onClick={() =>
            openGroupReservation({ departureName: departure.name, batchDate: departure.departureDate, tourSlug: departure.slug })
          }
          className="flex-1 rounded-full bg-redux-crimson px-4 py-2.5 text-[13px] font-bold text-white transition-colors duration-300 hover:bg-redux-crimson-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
        >
          Reserve a Seat <span aria-hidden="true">→</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => openBrochure({ label: 'Group Tour', value: departure.name, tourSlug: departure.slug })}
        className="flex-1 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-[13px] font-bold text-stone-800 transition-colors duration-300 hover:border-redux-crimson hover:text-redux-crimson focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
      >
        Get Brochure <span aria-hidden="true">↓</span>
      </button>
    </div>
  );
}
