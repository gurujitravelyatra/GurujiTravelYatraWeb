'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';

import type { CrmTourCard } from '@/server/crm/types';
import { PopularDestinationCard } from './PopularDestinationCard';
import { Reveal } from './Reveal';
import { RowFade } from './RowFade';
import { RAIL_ARROW_CLASS, useHorizontalRail } from './useHorizontalRail';

export interface TourRailSectionProps {
  /** Small uppercase line above the heading — omitted when the section has no approved copy for one. */
  eyebrow?: string;
  /** The `<h2>` content (plain words + the red italic accent). */
  title: ReactNode;
  /** Accessible name of the row itself, e.g. "Explore India tours". */
  railLabel: string;
  /** The header's "View all" link. Round 5, Part 5: optional — /tour-packages shows every tour already, so it has none. */
  viewAllLabel?: string;
  viewAllHref?: string;
  tours: CrmTourCard[];
  /** True when the section has more published tours than `tours` holds — the row then ends with a "View all tours" card. */
  hasMore?: boolean;
  /** Section spacing/background — the two home rails share everything else. */
  className: string;
  sectionTestId?: string;
  railTestId?: string;
}

/**
 * Round 3 (2026-11-17), Parts 1 / 1b / 2 — the ONE tour row both home rails
 * ("Popular Destinations" and "Explore Destinations") render through, so
 * their container, gutters, card width, gap, radius and shadow cannot drift
 * apart again (they were two separate layouts before: a wrapping grid and a
 * fixed-width scroller in a different container).
 *
 * One horizontal, scroll-snapping row at every width:
 *  - below 768px: cards are ~66vw (230-280px), so about one and a half show;
 *  - 768px+: 2 / 3 / 4 full cards per view (md / lg / xl), using the same
 *    card width and 20px gap the old grid had, so the first view is unchanged.
 *
 * The row's own padding + matching negative margin leaves room for the card
 * shadow and hover lift (an `overflow-x: auto` box clips vertically too),
 * without moving anything: the content box stays exactly the container width,
 * which is also what the percentage card widths resolve against.
 *
 * Arrows only exist when the row MEASURABLY overflows (never from a card
 * count — how many fit depends on the viewport), and only from 768px up,
 * where there is a mouse to need them.
 */
export function TourRailSection({
  eyebrow,
  title,
  railLabel,
  viewAllLabel,
  viewAllHref,
  tours,
  hasMore = false,
  className,
  sectionTestId,
  railTestId,
}: TourRailSectionProps) {
  // Round 5, Part 6: arrows, keyboard, drag and snap live in `useHorizontalRail`, shared with the Reviews row.
  const { edges, scrollByView, rowProps } = useHorizontalRail<HTMLUListElement>([tours, hasMore]);
  const showArrows = edges.overflow;
  const arrowClass = RAIL_ARROW_CLASS;

  return (
    <section data-testid={sectionTestId} className={className}>
      <div className="mx-auto max-w-[1320px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            {eyebrow && (
              <span className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest2 text-redux-crimson">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-redux-crimson" />
                {eyebrow}
              </span>
            )}
            <h2 className={`${eyebrow ? 'mt-3 ' : ''}font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl`}>{title}</h2>
          </Reveal>
          <Reveal delay={0.1} className="flex items-center gap-3">
            {viewAllHref && viewAllLabel && (
              <Link
                href={viewAllHref}
                className="group inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-800 transition-all duration-300 hover:-translate-y-0.5 hover:border-redux-crimson hover:bg-redux-crimson hover:text-white"
              >
                {viewAllLabel}
                <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
            {showArrows && (
              <span className="hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  aria-label={`Previous ${railLabel}`}
                  disabled={edges.atStart}
                  onClick={() => scrollByView(-1)}
                  className={arrowClass}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Next ${railLabel}`}
                  disabled={edges.atEnd}
                  onClick={() => scrollByView(1)}
                  className={arrowClass}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </span>
            )}
          </Reveal>
        </div>

        {/* Round 9, Part 1: the row fades in once as a whole; the cards inside never animate, so a swipe shows them already in place. */}
        <RowFade className="mt-10">
          {/* A scrollable row has to be reachable by keyboard, so the list itself takes focus for the arrow keys. */}
          <ul
            {...rowProps}
            role="list"
            aria-label={railLabel}
            data-testid={railTestId}
            className="no-scrollbar -mx-4 -mb-14 -mt-4 flex snap-x snap-proximity list-none gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-14 pt-4 outline-none [-webkit-overflow-scrolling:touch] focus-visible:ring-2 focus-visible:ring-redux-crimson/40 data-[dragging]:cursor-grabbing data-[dragging]:select-none data-[dragging]:snap-none sm:-mx-6 sm:scroll-px-6 sm:px-6 md:-mx-5 md:-mb-20 md:scroll-px-5 md:gap-5 md:px-5 md:pb-20"
          >
            {tours.map((tour, index) => (
              <li
                key={tour.slug}
                className="w-[clamp(230px,66vw,280px)] flex-none snap-start md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]"
              >
                <PopularDestinationCard tour={tour} priority={index < 2} />
              </li>
            ))}
            {hasMore && viewAllHref && (
              <li className="w-[clamp(230px,66vw,280px)] flex-none snap-start md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]">
                <Link
                  href={viewAllHref}
                  className="group flex h-full min-h-[280px] flex-col items-center justify-center gap-4 rounded-[1.75rem] border border-dashed border-redux-crimson/40 bg-redux-cream p-6 text-center transition-all duration-500 hover:-translate-y-2 hover:border-redux-crimson hover:shadow-[0_35px_70px_-30px_rgba(127,18,22,0.45)]"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-12 w-12 place-items-center rounded-full bg-redux-crimson text-white transition-transform duration-300 group-hover:translate-x-1"
                  >
                    <ArrowRight size={20} />
                  </span>
                  <span className="font-redux-display text-xl font-semibold text-stone-900">View all tours</span>
                </Link>
              </li>
            )}
          </ul>
        </RowFade>
      </div>
    </section>
  );
}
