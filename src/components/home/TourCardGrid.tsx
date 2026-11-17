import type { ReactNode } from 'react';

import type { CrmTourCard } from '@/server/crm/types';
import { PopularDestinationCard } from './PopularDestinationCard';
import { Reveal } from './Reveal';

export interface TourCardGridItem {
  key: string;
  tour: CrmTourCard;
  departureDate?: string;
  /** Optional controls under the card (outside its link) — /group-tours' reserve / brochure buttons. */
  actions?: ReactNode;
}

export interface TourCardGridProps {
  items: readonly TourCardGridItem[];
  /** Accessible name of the list. */
  label: string;
  'data-testid'?: string;
}

/**
 * Round 4 (2026-11-18), Part 9 — the FULL tour lists on /tour-packages and
 * /group-tours, using the home page's own tour card (`PopularDestinationCard`
 * — one component, no copies).
 *
 * Same card width as the home rows: the grid is capped at the home rows'
 * 1320px container with their 20px gap, so 4 / 3 / 2 columns (xl / lg / md)
 * give exactly the home card widths. Same entrance as the home rows: each
 * card rises in, the first four staggered by 0.12s.
 *
 * Below 768px: one column of full-width cards (decided default — a long
 * sideways strip is hard to browse on a full listing; the row option is in
 * design-review/round4/after/listing-mobile-options.png).
 */
export function TourCardGrid({ items, label, 'data-testid': testId }: TourCardGridProps) {
  return (
    <ul
      role="list"
      aria-label={label}
      data-testid={testId}
      className="mx-auto grid w-full max-w-[1320px] list-none grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4"
    >
      {items.map((item, index) => (
        <li key={item.key}>
          <Reveal delay={index < 4 ? Math.min(index * 0.12, 0.4) : 0} className="flex h-full flex-col">
            <div className="flex-1">
              <PopularDestinationCard tour={item.tour} departureDate={item.departureDate} />
            </div>
            {item.actions}
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
