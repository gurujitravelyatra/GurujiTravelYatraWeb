'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';

import type { Review } from '@/lib/reviews';
import { ReviewCard, ReviewDialog } from '@/components/reviews/ReviewCard';
import { Reveal } from './Reveal';
import { RAIL_ARROW_CLASS, useHorizontalRail } from './useHorizontalRail';

export interface ReviewsSectionProps {
  reviews: Review[];
}

/**
 * Round 5 (2026-11-21), Part 6 — "Reviews", between the postcards and the
 * WhatsApp card on the home page. Sizes are the reference's: 257 x 360px
 * cards, radius 20px, its two-layer shadow, a 163px photo, 8px 12px body,
 * 16px stars, 14px/20px text cut to four lines, a 38px avatar with the name
 * (16px/20px) and trip (14px/20px, #AAAAAA). The row scrolls sideways with a
 * 24px gap and 16px of padding around it so the shadows are not cut; it snaps
 * on mobile (about 1.3 cards in view), and on desktop has the same previous /
 * next arrows, keyboard and drag as the tour rows (`useHorizontalRail`).
 *
 * Everything is in the marketing font (Google Sans). Cards rise in with a
 * small stagger as the section scrolls into view (`Reveal`; reduced motion
 * shows them in place). Renders nothing for an empty list.
 *
 * Round 6 (2026-11-21), Part 3: "View All" (the reference header's link)
 * now leads to /reviews, styled like the tour rows' "View all" pill.
 */
export function ReviewsSection({ reviews }: ReviewsSectionProps) {
  const [openReview, setOpenReview] = useState<Review | null>(null);
  const { edges, scrollByView, rowProps } = useHorizontalRail<HTMLUListElement>([reviews]);

  if (reviews.length === 0) return null;

  return (
    <section data-testid="section-reviews" aria-labelledby="reviews-heading" className="bg-white px-4 pt-16 font-marketing sm:px-6 sm:pt-24 lg:px-8">
      <div className="mx-auto max-w-[1320px]">
        <div className="flex items-center justify-between gap-4 pb-4">
          <h2 id="reviews-heading" className="text-xl font-bold leading-7 text-black md:text-2xl md:leading-8">
            Reviews
          </h2>
          <div className="flex items-center gap-3">
            <Link
              href="/reviews"
              data-testid="reviews-view-all"
              className="group inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-800 transition-all duration-300 hover:-translate-y-0.5 hover:border-redux-crimson hover:bg-redux-crimson hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              View All
              <ArrowUpRight size={16} aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
            {edges.overflow && (
              <span className="hidden items-center gap-2 md:flex">
                <button type="button" aria-label="Previous reviews" disabled={edges.atStart} onClick={() => scrollByView(-1)} className={RAIL_ARROW_CLASS}>
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next reviews" disabled={edges.atEnd} onClick={() => scrollByView(1)} className={RAIL_ARROW_CLASS}>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </span>
            )}
          </div>
        </div>

        <ul
          {...rowProps}
          role="list"
          aria-label="Customer reviews"
          data-testid="reviews-row"
          className="no-scrollbar -mx-4 flex list-none gap-6 overflow-x-auto overscroll-x-contain scroll-px-4 p-4 outline-none [-webkit-overflow-scrolling:touch] focus-visible:ring-2 focus-visible:ring-redux-crimson/40 data-[dragging]:cursor-grabbing data-[dragging]:select-none max-md:snap-x max-md:snap-mandatory sm:-mx-6 sm:scroll-px-6 sm:px-6"
        >
          {reviews.map((review, index) => (
            <li key={review.id} className="flex-none snap-start">
              <Reveal delay={Math.min(index, 5) * 0.08}>
                <ReviewCard review={review} onReadMore={setOpenReview} />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      {openReview && <ReviewDialog review={openReview} onClose={() => setOpenReview(null)} />}
    </section>
  );
}
