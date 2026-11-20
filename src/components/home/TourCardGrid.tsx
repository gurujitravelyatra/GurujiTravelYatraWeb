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
 * Below 768px (Round 5, Part 5e): the home rows' mobile swipe row instead
 * of one column — same card width (230-280px, about one and a half in
 * view), 16px gap, snap to each card, and the same padding / negative margin
 * so the card shadow and lift are not clipped. It runs out to the screen
 * edge through the page gutter (`--gx`), keeping the gutter as scroll
 * padding. From 768px up it is the grid, unchanged.
 */
export function TourCardGrid({ items, label, 'data-testid': testId }: TourCardGridProps) {
  return (
    <ul
      role="list"
      aria-label={label}
      data-testid={testId}
      className="no-scrollbar mx-auto w-full max-w-[1320px] list-none max-md:-mb-14 max-md:-mt-4 max-md:mx-[calc(var(--gx)*-1)] max-md:flex max-md:w-auto max-md:snap-x max-md:snap-mandatory max-md:gap-4 max-md:overflow-x-auto max-md:overscroll-x-contain max-md:scroll-px-[var(--gx)] max-md:px-[var(--gx)] max-md:pb-14 max-md:pt-4 max-md:[-webkit-overflow-scrolling:touch] md:grid md:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4"
    >
      {items.map((item, index) => (
        <li key={item.key} className="max-md:w-[clamp(230px,66vw,280px)] max-md:flex-none max-md:snap-start">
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
