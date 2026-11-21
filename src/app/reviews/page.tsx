import type { Metadata } from 'next';
import Link from 'next/link';

import { getReviewsPage } from '@/server/reviews/get-reviews';

import { SiteShell } from '@/components/layout/SiteShell';
import { ReviewsGrid } from '@/components/reviews/ReviewsGrid';

export const metadata: Metadata = {
  title: 'Reviews',
  description: 'Reviews from Guruji Travel Yatra travellers: their star ratings, their own words and photos from their trips.',
  alternates: {
    canonical: '/reviews',
  },
};

/** Same as every CRM-reading page: rendered on request (see `src/app/page.tsx`). */
export const dynamic = 'force-dynamic';

/**
 * Round 6 (2026-11-21), Part 3 — `/reviews`: every approved review, first
 * page rendered on the server, then "Load more" (`ReviewsGrid`). With no
 * approved reviews yet the page says so plainly rather than showing an
 * empty grid.
 */
export default async function ReviewsPage() {
  const { reviews, nextCursor } = await getReviewsPage();

  return (
    <SiteShell activePath="/reviews" pageLabel="Reviews">
      <section data-testid="reviews-page" className="bg-white px-4 pb-16 pt-6 font-marketing sm:px-6 sm:pb-24 sm:pt-10 lg:px-8">
        <div className="mx-auto max-w-[1320px]">
          <header className="mb-8 sm:mb-10">
            <h1 className="text-[28px] font-bold leading-9 text-black md:text-[36px] md:leading-[44px]">Reviews</h1>
            <p className="mt-2 max-w-[560px] text-base leading-6 text-stone-600">What our travellers wrote after their trips.</p>
          </header>

          {reviews.length > 0 ? (
            <ReviewsGrid initialReviews={reviews} initialCursor={nextCursor} />
          ) : (
            <div data-testid="reviews-empty" className="rounded-[20px] bg-redux-cream px-6 py-12 text-center">
              <p className="text-base leading-6 text-stone-700">There are no reviews to show yet.</p>
              <Link
                href="/tour-packages"
                className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-redux-crimson px-6 py-3 text-sm font-bold text-white transition-colors duration-300 hover:bg-redux-crimson-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
              >
                See our tours
              </Link>
            </div>
          )}
        </div>
      </section>
    </SiteShell>
  );
}
