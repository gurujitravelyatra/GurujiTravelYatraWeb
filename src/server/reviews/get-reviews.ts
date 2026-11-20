import type { Review } from '@/lib/reviews';

/**
 * Round 5 (2026-11-21), Part 6 — the ONE place the Reviews section gets its
 * reviews from.
 *
 * The owner has not decided yet where customers will submit reviews (a CRM
 * form, Google reviews, or manual entry from WhatsApp), so in production this
 * returns an empty list and the home page hides the whole section. When the
 * source is chosen, this function is the only thing that changes (see the
 * suggested CRM endpoint in the Round 5 report).
 *
 * Sample data ("Sample Reviewer 1", "Sample trip"), clearly fake, is returned
 * ONLY when `USE_FIXTURES=1` outside a production build — for screenshots and
 * tests. `process.env.NODE_ENV` is inlined at build time, so a production
 * build drops this branch and the sample module entirely; a production server
 * started with USE_FIXTURES set refuses to start (`src/instrumentation.ts`).
 */
export async function getReviews(): Promise<Review[]> {
  if (process.env.NODE_ENV !== 'production' && process.env.USE_FIXTURES === '1') {
    const { SAMPLE_REVIEWS } = await import('./test-support/sample-reviews');
    return SAMPLE_REVIEWS;
  }
  return [];
}
