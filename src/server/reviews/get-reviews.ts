import type { Review } from '@/lib/reviews';

import { listPublicReviews, type ReviewsPage } from './crm-reviews';

/**
 * Round 6 (2026-11-21), Part 2 — where the home page's Reviews section and
 * the /reviews page get their reviews: the CRM's approved reviews
 * (`GET /public/reviews`, via `crm-reviews.ts`).
 *
 * A CRM failure never breaks a page: it is logged and treated as "no
 * reviews", so the home section hides itself and /reviews shows its empty
 * message. The 60-second cache and the CRM's `reviews` revalidation are in
 * `listPublicReviews()`.
 *
 * Sample data ("Sample Reviewer 1", "Sample trip"), clearly fake, is used
 * ONLY when `USE_FIXTURES=1` outside a production build — for screenshots
 * and tests. `process.env.NODE_ENV` is inlined at build time, so a production
 * build drops that branch and the sample module entirely; a production server
 * started with USE_FIXTURES set refuses to start (`src/instrumentation.ts`).
 */

/** How many reviews the home page row shows. */
export const HOME_REVIEWS_LIMIT = 12;
/** How many reviews each /reviews page load adds. */
export const REVIEWS_PAGE_SIZE = 12;

/** One page of approved reviews; `nextCursor` is null on the last page. Never throws. */
export async function getReviewsPage({ limit = REVIEWS_PAGE_SIZE, cursor }: { limit?: number; cursor?: string | null } = {}): Promise<ReviewsPage> {
  // Written out in full (not a helper) so the production build can see this branch is dead and drop the sample module.
  if (process.env.NODE_ENV !== 'production' && process.env.USE_FIXTURES === '1') {
    const { SAMPLE_REVIEWS } = await import('./test-support/sample-reviews');
    const start = Math.max(0, Number(cursor ?? '0') || 0);
    const next = start + limit;
    return { reviews: SAMPLE_REVIEWS.slice(start, next), nextCursor: next < SAMPLE_REVIEWS.length ? String(next) : null };
  }
  try {
    return await listPublicReviews({ limit, cursor });
  } catch (error) {
    console.error(`[reviews] could not load approved reviews; showing none: ${error instanceof Error ? error.message : String(error)}`);
    return { reviews: [], nextCursor: null };
  }
}

/** The home page row: the first approved reviews, or none. */
export async function getReviews(): Promise<Review[]> {
  return (await getReviewsPage({ limit: HOME_REVIEWS_LIMIT })).reviews;
}
