import type { ReviewRequestCheck, SubmitReviewResult } from './crm-reviews';

/**
 * Local preview of the review flow (2026-11-25): `/review/preview-valid`,
 * `/review/preview-used`, `/review/preview-expired`, with a mock submit that
 * waits one second and succeeds. See `test-support/preview-review-links.ts`.
 *
 * ONLY when USE_FIXTURES=1 outside a production build. Each check is written
 * out in full (not a shared helper) so the production build sees the branch
 * is dead and drops the preview module, as in `get-reviews.ts`. A production
 * server started with USE_FIXTURES set refuses to start (`src/instrumentation.ts`).
 *
 * Both return null for anything that is not a preview link, and always in
 * production: the caller then goes to the CRM as normal.
 */

const PREVIEW_PREFIX = 'preview-';

/** The preview link's state, or null when this is not a preview link (or previews are off). */
export async function previewReviewLink(token: string): Promise<ReviewRequestCheck | null> {
  if (process.env.NODE_ENV !== 'production' && process.env.USE_FIXTURES === '1' && token.startsWith(PREVIEW_PREFIX)) {
    const { previewLinkCheck } = await import('./test-support/preview-review-links');
    return previewLinkCheck(token);
  }
  return null;
}

/** The mock submit's result for a preview link, or null when this is not one (or previews are off). */
export async function submitPreviewReview(token: string): Promise<SubmitReviewResult | null> {
  if (process.env.NODE_ENV !== 'production' && process.env.USE_FIXTURES === '1' && token.startsWith(PREVIEW_PREFIX)) {
    const { previewSubmit } = await import('./test-support/preview-review-links');
    return previewSubmit();
  }
  return null;
}
