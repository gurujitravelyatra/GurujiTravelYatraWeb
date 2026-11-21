import 'server-only';

import { getCrmApiUrl, getWebsiteApiKey } from '@/server/crm/config';
import type { ReviewLinkProblem, ReviewFieldErrors, ReviewFieldName } from '@/lib/review-form-rules';
import { clampRating, type Review } from '@/lib/reviews';

/**
 * Round 6 (2026-11-21) — EVERY call this website makes to the CRM's review
 * endpoints, in one file. All of them run on the server and send
 * `x-website-api-key` (WEBSITE_API_KEY); the key never reaches the browser.
 *
 * The contract (CRM brief, Part C):
 *  - GET  /public/review-requests/:token -> 200 {valid, tourName, travelDates, firstName}
 *         or 410 {reason: "used" | "expired" | "revoked" | "not_found"}
 *  - POST /public/reviews (multipart/form-data): token, displayName, rating, text,
 *         consentToPublish ("true"), turnstileToken, photos (0-4 files)
 *         -> 201 {id, status: "PENDING"}, 400 per-field errors, 410 as above, 429 rate limited
 *  - GET  /public/reviews?limit=&cursor= -> {items: [{id, displayName, tripName, rating, text,
 *         photos: [url], initial, submittedAt}], nextCursor}
 *
 * NEVER CALL `submitReview()` FROM A TEST AGAINST THE REAL CRM: tests point
 * `CRM_API_URL` at the local `FakeCrmServer`.
 */

/** The CRM gets this long to answer a review call before the website gives up. */
const CRM_TIMEOUT_MS = 15_000;
/** Cache tag for the approved-reviews list. The CRM revalidates it by POSTing `{paths: ["reviews"]}` to /api/revalidate. */
export const REVIEWS_CACHE_TAG = 'crm:reviews';

function crmUrl(path: string, query?: Record<string, string | number | undefined>): string {
  const url = new URL(`${getCrmApiUrl()}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  return url.toString();
}

function apiKeyHeaders(): Record<string, string> {
  const key = getWebsiteApiKey();
  return key ? { 'x-website-api-key': key } : {};
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

const LINK_PROBLEMS: ReadonlySet<string> = new Set(['used', 'expired', 'revoked', 'not_found']);

/** The 410 `reason`, at the top level or inside the CRM's usual `{message: {...}}` error envelope. */
function linkProblemFrom(body: unknown): ReviewLinkProblem {
  const record = asRecord(body);
  const nested = asRecord(record.message);
  const reason = [record.reason, nested.reason, nested.code].find((value) => typeof value === 'string' && LINK_PROBLEMS.has(value.toLowerCase()));
  return typeof reason === 'string' ? (reason.toLowerCase() as ReviewLinkProblem) : 'not_found';
}

// ---------------------------------------------------------------------------
// GET /public/review-requests/:token
// ---------------------------------------------------------------------------

export type ReviewRequestCheck =
  | { status: 'valid'; tourName: string; travelDates: string; firstName: string }
  | { status: 'invalid'; reason: ReviewLinkProblem };

/** Is this review link still usable? Never cached: a link stops working the moment it is used. */
export async function checkReviewRequest(token: string): Promise<ReviewRequestCheck> {
  if (!getWebsiteApiKey()) {
    console.error('[reviews] WEBSITE_API_KEY is not set; cannot check a review link.');
    return { status: 'invalid', reason: 'unavailable' };
  }
  try {
    const response = await fetch(crmUrl(`/public/review-requests/${encodeURIComponent(token)}`), {
      headers: { Accept: 'application/json', ...apiKeyHeaders() },
      cache: 'no-store',
      signal: AbortSignal.timeout(CRM_TIMEOUT_MS),
    });
    const body = await readJson(response);
    if (response.status === 410 || response.status === 404) return { status: 'invalid', reason: linkProblemFrom(body) };
    if (!response.ok) {
      console.error(`[reviews] GET /public/review-requests answered ${response.status}.`);
      return { status: 'invalid', reason: 'unavailable' };
    }
    const record = asRecord(body);
    if (record.valid !== true || typeof record.tourName !== 'string' || typeof record.firstName !== 'string') {
      console.error('[reviews] GET /public/review-requests returned a body that does not match the contract.');
      return { status: 'invalid', reason: 'unavailable' };
    }
    return {
      status: 'valid',
      tourName: record.tourName,
      travelDates: typeof record.travelDates === 'string' ? record.travelDates : '',
      firstName: record.firstName,
    };
  } catch (error) {
    console.error(`[reviews] GET /public/review-requests failed: ${error instanceof Error ? error.message : String(error)}`);
    return { status: 'invalid', reason: 'unavailable' };
  }
}

// ---------------------------------------------------------------------------
// POST /public/reviews
// ---------------------------------------------------------------------------

export type SubmitReviewResult =
  | { status: 'created'; id: string }
  | { status: 'invalid-fields'; fields: ReviewFieldErrors }
  | { status: 'link-problem'; reason: ReviewLinkProblem }
  | { status: 'rate-limited' }
  | { status: 'failed' };

const FIELD_NAMES: ReadonlySet<string> = new Set(['rating', 'displayName', 'text', 'consentToPublish', 'turnstileToken', 'photos']);

/**
 * The CRM's 400 per-field errors, read leniently: `{fields: {name: msg | [msg]}}`,
 * `{errors: {...}}`, or the same inside `message`. Unknown field names are
 * dropped (the form has nowhere to show them); the caller shows a general
 * message if nothing usable is left.
 */
function fieldErrorsFrom(body: unknown): ReviewFieldErrors {
  const record = asRecord(body);
  const nested = asRecord(record.message);
  const source = [record.fields, record.errors, nested.fields, nested.errors].map(asRecord).find((value) => Object.keys(value).length > 0) ?? {};
  const fields: ReviewFieldErrors = {};
  for (const [name, value] of Object.entries(source)) {
    if (!FIELD_NAMES.has(name)) continue;
    const message = Array.isArray(value) ? value.find((item) => typeof item === 'string') : value;
    if (typeof message === 'string' && message.trim()) fields[name as ReviewFieldName] = message;
  }
  return fields;
}

/** Sends one review to the CRM. `form` is the multipart body exactly as the contract names its fields. */
export async function submitReview(form: FormData): Promise<SubmitReviewResult> {
  if (!getWebsiteApiKey()) {
    console.error('[reviews] WEBSITE_API_KEY is not set; refusing to send a review to the CRM.');
    return { status: 'failed' };
  }
  try {
    const response = await fetch(crmUrl('/public/reviews'), {
      method: 'POST',
      // No Content-Type: fetch sets multipart/form-data with its boundary itself.
      headers: { Accept: 'application/json', ...apiKeyHeaders() },
      body: form,
      cache: 'no-store',
      signal: AbortSignal.timeout(CRM_TIMEOUT_MS * 4),
    });
    const body = await readJson(response);
    if (response.status === 201 || response.ok) {
      const id = asRecord(body).id;
      return { status: 'created', id: typeof id === 'string' ? id : '' };
    }
    if (response.status === 400) return { status: 'invalid-fields', fields: fieldErrorsFrom(body) };
    if (response.status === 410) return { status: 'link-problem', reason: linkProblemFrom(body) };
    if (response.status === 429) return { status: 'rate-limited' };
    console.error(`[reviews] POST /public/reviews answered ${response.status}.`);
    return { status: 'failed' };
  } catch (error) {
    console.error(`[reviews] POST /public/reviews failed: ${error instanceof Error ? error.message : String(error)}`);
    return { status: 'failed' };
  }
}

// ---------------------------------------------------------------------------
// GET /public/reviews
// ---------------------------------------------------------------------------

export interface ReviewsPage {
  reviews: Review[];
  nextCursor: string | null;
}

/** Only http(s) picture addresses are shown; anything else in `photos` is dropped. */
function isPhotoUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}

/** One contract item -> the site's `Review`, or `null` (logged) when a required field is missing. */
function toReview(item: unknown): Review | null {
  const record = asRecord(item);
  const { id, displayName, tripName, rating, text } = record;
  if (typeof id !== 'string' || typeof displayName !== 'string' || typeof text !== 'string' || typeof rating !== 'number') return null;
  return {
    id,
    name: displayName,
    tripName: typeof tripName === 'string' ? tripName : '',
    rating: clampRating(rating),
    text,
    photos: Array.isArray(record.photos) ? record.photos.filter(isPhotoUrl) : [],
    initial: typeof record.initial === 'string' ? record.initial : undefined,
    submittedAt: typeof record.submittedAt === 'string' ? record.submittedAt : undefined,
  };
}

/**
 * Approved reviews, newest/featured first as the CRM orders them. Cached
 * for 60 seconds under `crm:reviews`; the CRM clears that the moment a
 * review is approved, rejected or hidden (`POST /api/revalidate` with
 * `{paths: ["reviews"]}`). Throws on failure — callers decide how to degrade.
 */
export async function listPublicReviews({ limit, cursor }: { limit: number; cursor?: string | null }): Promise<ReviewsPage> {
  const response = await fetch(crmUrl('/public/reviews', { limit, cursor: cursor ?? undefined }), {
    headers: { Accept: 'application/json', ...apiKeyHeaders() },
    next: { revalidate: 60, tags: [REVIEWS_CACHE_TAG] },
    signal: AbortSignal.timeout(CRM_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`GET /public/reviews answered ${response.status}`);
  const body = asRecord(await readJson(response));
  if (!Array.isArray(body.items)) throw new Error('GET /public/reviews returned no `items` array');

  const reviews: Review[] = [];
  let dropped = 0;
  for (const item of body.items) {
    const review = toReview(item);
    if (review) reviews.push(review);
    else dropped += 1;
  }
  if (dropped > 0) console.warn(`[reviews] GET /public/reviews: dropped ${dropped} item(s) that do not match the contract.`);
  return { reviews, nextCursor: typeof body.nextCursor === 'string' && body.nextCursor ? body.nextCursor : null };
}
