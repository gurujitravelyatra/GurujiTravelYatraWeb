import { NextResponse, type NextRequest } from 'next/server';

import {
  REVIEW_MAX_PHOTOS,
  REVIEW_MESSAGES,
  REVIEW_PHOTO_MAX_BYTES,
  acceptedPhotoType,
  isPlausibleReviewToken,
  validateReviewFields,
  type ReviewFieldErrors,
} from '@/lib/review-form-rules';
import { submitReview, type SubmitReviewResult } from '@/server/reviews/crm-reviews';
import { REVIEWS_PAGE_SIZE, getReviewsPage } from '@/server/reviews/get-reviews';
import { previewReviewLink, submitPreviewReview } from '@/server/reviews/review-preview';

import { apiFailure, apiSuccess, handleRoute } from '../_lib/json';

/**
 * Round 6 (2026-11-21), Part 3 — `GET /api/reviews?cursor=`: the next page
 * of approved reviews for the /reviews "Load more" button,
 * `{data: {reviews, nextCursor}}`. Read through `getReviewsPage()` (the
 * same cached CRM read the page itself uses), so the browser never talks to
 * the CRM. A cursor is opaque: passed back exactly as the CRM gave it.
 *
 * Round 6 (2026-11-21), Part 1 — `POST /api/reviews`: the review form's
 * submit target. The browser cannot call the CRM itself (that needs
 * WEBSITE_API_KEY), so this route checks the form with the same rules the
 * form uses (`review-form-rules.ts`), rebuilds the multipart body with
 * exactly the contract's field names, and hands it to `submitReview()`.
 *
 * Answers, all in the `_lib/json` envelope:
 *  - 201 `{data: {received: true}}`
 *  - 400 `{error, fields}` (per field, from this route or from the CRM)
 *  - 410 `{error, reason}` (the link was used, expired or withdrawn)
 *  - 413 body far too large, 429 rate limited, 502 the CRM could not take it
 */

/** Four 10 MB photos plus the text fields, with room for multipart overhead. */
const MAX_BODY_BYTES = REVIEW_MAX_PHOTOS * REVIEW_PHOTO_MAX_BYTES + 1024 * 1024;

const VALIDATION_MESSAGE = 'Some details need fixing before we can send your review.';

function fieldFailure(fields: ReviewFieldErrors) {
  const asLists = Object.fromEntries(Object.entries(fields).map(([name, message]) => [name, [message as string]]));
  return apiFailure(400, VALIDATION_MESSAGE, asLists);
}

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export async function POST(request: NextRequest) {
  return handleRoute('POST /api/reviews', async () => {
    const declaredLength = Number(request.headers.get('content-length') ?? '0');
    if (declaredLength > MAX_BODY_BYTES) return apiFailure(413, 'These photos are too large to send together. Please remove one and try again.');

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return apiFailure(400, 'Expected a multipart form body.');
    }

    const token = text(form, 'token');
    // A local preview link (USE_FIXTURES=1, never in production) is checked and "sent" without the CRM.
    const preview = await previewReviewLink(token);
    if (preview ? preview.status !== 'valid' : !isPlausibleReviewToken(token)) {
      const reason = preview?.status === 'invalid' ? preview.reason : 'not_found';
      return NextResponse.json({ error: 'This review link is not valid.', reason }, { status: 410 });
    }

    const ratingText = text(form, 'rating');
    const rating = /^[1-5]$/.test(ratingText) ? Number(ratingText) : null;
    const fields = validateReviewFields({
      rating,
      displayName: text(form, 'displayName'),
      text: text(form, 'text'),
      consent: text(form, 'consentToPublish') === 'true',
      turnstileToken: text(form, 'turnstileToken'),
    });

    const photos = form.getAll('photos').filter((value): value is File => typeof value !== 'string' && value.size > 0);
    if (photos.length > REVIEW_MAX_PHOTOS) fields.photos = REVIEW_MESSAGES.photoCount;
    for (const photo of photos) {
      if (!acceptedPhotoType(photo)) fields.photos = `"${photo.name}" ${REVIEW_MESSAGES.photoType}`;
      else if (photo.size > REVIEW_PHOTO_MAX_BYTES) fields.photos = `"${photo.name}" ${REVIEW_MESSAGES.photoSize}`;
    }
    if (Object.keys(fields).length > 0) return fieldFailure(fields);

    const outgoing = new FormData();
    outgoing.set('token', token);
    outgoing.set('displayName', text(form, 'displayName').trim());
    outgoing.set('rating', String(rating));
    outgoing.set('text', text(form, 'text').trim());
    outgoing.set('consentToPublish', 'true');
    outgoing.set('turnstileToken', text(form, 'turnstileToken'));
    for (const photo of photos) outgoing.append('photos', photo, photo.name);

    // A preview link never falls through to the real CRM.
    const result: SubmitReviewResult = preview ? ((await submitPreviewReview(token)) ?? { status: 'failed' }) : await submitReview(outgoing);
    switch (result.status) {
      case 'created':
        return apiSuccess({ received: true }, 201);
      case 'invalid-fields':
        return Object.keys(result.fields).length > 0
          ? fieldFailure(result.fields)
          : apiFailure(400, 'Some details could not be verified. Please check the form and try again.');
      case 'link-problem':
        return NextResponse.json({ error: 'This review link can no longer be used.', reason: result.reason }, { status: 410 });
      case 'rate-limited':
        return apiFailure(429, 'Too many tries in a short time. Please wait a minute and send it again.');
      default:
        return apiFailure(502, 'We could not send your review just now. Please try again in a few minutes.');
    }
  });
}

export async function GET(request: NextRequest) {
  return handleRoute('GET /api/reviews', async () => {
    const cursor = request.nextUrl.searchParams.get('cursor');
    if (cursor !== null && !/^[A-Za-z0-9_.:=-]{1,200}$/.test(cursor)) return apiFailure(400, 'Invalid cursor.');
    const page = await getReviewsPage({ limit: REVIEWS_PAGE_SIZE, cursor });
    return apiSuccess(page);
  });
}
