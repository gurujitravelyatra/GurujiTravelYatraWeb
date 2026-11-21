'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';

import type { Review } from '@/lib/reviews';
import { Reveal } from '@/components/home/Reveal';

import { ReviewCard, ReviewDialog } from './ReviewCard';

export interface ReviewsGridProps {
  initialReviews: Review[];
  initialCursor: string | null;
}

/**
 * Round 6 (2026-11-21), Part 3 — every approved review on /reviews: the
 * same cards as the home row in a grid (1 column on phones, 2 from md, 3
 * from lg, 4 from xl), the same "Read more" window, and a "Load more"
 * button that fetches the next page from `GET /api/reviews?cursor=`. New
 * cards rise in like the home row's (none of that with reduced motion);
 * focus moves to the first new card so keyboard users carry on from there.
 */
export function ReviewsGrid({ initialReviews, initialCursor }: ReviewsGridProps) {
  const [reviews, setReviews] = React.useState(initialReviews);
  const [cursor, setCursor] = React.useState(initialCursor);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [openReview, setOpenReview] = React.useState<Review | null>(null);
  /** Index of the first card a "Load more" added, focused once it is on screen. */
  const pendingFocus = React.useRef<number | null>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    if (pendingFocus.current === null) return;
    listRef.current?.querySelectorAll<HTMLElement>('[data-review-item]')[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  }, [reviews]);

  const loadMore = async () => {
    if (!cursor || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/reviews?cursor=${encodeURIComponent(cursor)}`);
      if (!response.ok) throw new Error(String(response.status));
      const { data } = (await response.json()) as { data: { reviews: Review[]; nextCursor: string | null } };
      const known = new Set(reviews.map((review) => review.id));
      const fresh = data.reviews.filter((review) => !known.has(review.id));
      setReviews((current) => [...current, ...fresh]);
      setCursor(data.nextCursor);
      if (fresh.length > 0) pendingFocus.current = reviews.length;
    } catch {
      setError('We could not load more reviews just now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ul ref={listRef} role="list" aria-label="Customer reviews" data-testid="reviews-grid" className="grid list-none grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {reviews.map((review, index) => (
          <li key={review.id} data-review-item tabIndex={-1} className="rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson">
            <Reveal delay={(index % 4) * 0.06}>
              <ReviewCard review={review} onReadMore={setOpenReview} widthClass="w-full" />
            </Reveal>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-col items-center gap-3">
        {error && (
          <p role="alert" className="text-sm text-redux-crimson">
            {error}
          </p>
        )}
        {cursor && (
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            aria-busy={loading || undefined}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-7 py-3 text-sm font-bold text-stone-800 transition-colors duration-300 hover:border-redux-crimson hover:bg-redux-crimson hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
          >
            {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {loading ? 'Loading…' : 'Load more reviews'}
          </button>
        )}
      </div>

      {openReview && <ReviewDialog review={openReview} onClose={() => setOpenReview(null)} />}
    </>
  );
}
