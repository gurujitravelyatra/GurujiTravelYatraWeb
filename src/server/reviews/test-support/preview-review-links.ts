import type { ReviewRequestCheck, SubmitReviewResult } from '../crm-reviews';

/**
 * CLEARLY FAKE review links for previewing the review flow locally — ONLY
 * loaded through `review-preview.ts` when USE_FIXTURES=1 outside a
 * production build. Nothing here talks to the CRM.
 *
 *   /review/preview-valid    the form, for a sample booking
 *   /review/preview-used     "already sent"
 *   /review/preview-expired  "this link has expired"
 *
 * Any other `preview-…` link shows "not valid".
 */
export const PREVIEW_REVIEW_LINKS: Readonly<Record<string, ReviewRequestCheck>> = {
  'preview-valid': { status: 'valid', tourName: 'Sample Tour', travelDates: 'Sample dates', firstName: 'Sample' },
  'preview-used': { status: 'invalid', reason: 'used' },
  'preview-expired': { status: 'invalid', reason: 'expired' },
};

/** How long the mock submit waits, so the "Sending…" state can be seen. */
export const PREVIEW_SUBMIT_DELAY_MS = 1000;

export function previewLinkCheck(token: string): ReviewRequestCheck {
  return PREVIEW_REVIEW_LINKS[token] ?? { status: 'invalid', reason: 'not_found' };
}

/** The mock submit: waits, then succeeds. The review goes nowhere. */
export async function previewSubmit(): Promise<SubmitReviewResult> {
  await new Promise((resolve) => setTimeout(resolve, PREVIEW_SUBMIT_DELAY_MS));
  return { status: 'created', id: 'preview' };
}
