/**
 * Round 6 (2026-11-21), Part 1 — the review form's rules, shared by the
 * browser form (`ReviewForm`) and the website's own submit route
 * (`POST /api/reviews`), so the two can never disagree about what is valid.
 * The numbers are the CRM's (`POST /public/reviews` contract); the CRM checks
 * them again on its side.
 */

export const REVIEW_RATING_WORDS = ['Poor', 'Okay', 'Good', 'Very good', 'Excellent'] as const;

export const REVIEW_NAME_MIN = 2;
export const REVIEW_NAME_MAX = 40;
export const REVIEW_TEXT_MIN = 30;
export const REVIEW_TEXT_MAX = 1500;
export const REVIEW_MAX_PHOTOS = 4;
/** Per photo, after the browser has shrunk it (the CRM's own limit). */
export const REVIEW_PHOTO_MAX_BYTES = 10 * 1024 * 1024;

/** The types the CRM accepts. HEIC/HEIF is what iPhones save by default. */
export const REVIEW_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'] as const;
/** For `<input accept>`: some phones report HEIC with an empty type, so the extensions are listed too. */
export const REVIEW_PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif';

const EXTENSION_TYPES: Record<string, (typeof REVIEW_PHOTO_TYPES)[number]> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
};

/** The file's accepted type, from its reported type or (when the phone reports none) its extension; `null` when not accepted. */
export function acceptedPhotoType(file: { type: string; name: string }): (typeof REVIEW_PHOTO_TYPES)[number] | null {
  const type = file.type.toLowerCase();
  if ((REVIEW_PHOTO_TYPES as readonly string[]).includes(type)) return type as (typeof REVIEW_PHOTO_TYPES)[number];
  if (type && type !== 'application/octet-stream') return null;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_TYPES[extension] ?? null;
}

export const REVIEW_MESSAGES = {
  rating: 'Please choose a star rating.',
  displayNameRequired: 'Please enter the name to show with your review.',
  displayNameLength: `Please use ${REVIEW_NAME_MIN} to ${REVIEW_NAME_MAX} characters.`,
  textRequired: 'Please write your review.',
  textShort: `Please write at least ${REVIEW_TEXT_MIN} characters.`,
  textLong: `Please keep your review under ${REVIEW_TEXT_MAX} characters.`,
  consent: 'Please tick the box so we can show your review.',
  turnstile: 'Please wait for the security check to finish, then try again.',
  photoType: 'is not a photo we can use. Please choose a JPG, PNG, WEBP or HEIC picture.',
  photoSize: 'is too large. Please choose a photo under 10 MB.',
  photoCount: `You can add up to ${REVIEW_MAX_PHOTOS} photos.`,
} as const;

export interface ReviewFieldValues {
  rating: number | null;
  displayName: string;
  text: string;
  consent: boolean;
  turnstileToken: string;
}

export type ReviewFieldName = 'rating' | 'displayName' | 'text' | 'consentToPublish' | 'turnstileToken' | 'photos';
export type ReviewFieldErrors = Partial<Record<ReviewFieldName, string>>;

/** Character count the way the counter shows it: surrounding spaces do not count. */
export function reviewTextLength(text: string): number {
  return Array.from(text.trim()).length;
}

/** Every text-field rule, in one place. Empty object = valid. */
export function validateReviewFields(values: ReviewFieldValues): ReviewFieldErrors {
  const errors: ReviewFieldErrors = {};

  if (!values.rating || !Number.isInteger(values.rating) || values.rating < 1 || values.rating > 5) {
    errors.rating = REVIEW_MESSAGES.rating;
  }

  const nameLength = Array.from(values.displayName.trim()).length;
  if (nameLength === 0) errors.displayName = REVIEW_MESSAGES.displayNameRequired;
  else if (nameLength < REVIEW_NAME_MIN || nameLength > REVIEW_NAME_MAX) errors.displayName = REVIEW_MESSAGES.displayNameLength;

  const textLength = reviewTextLength(values.text);
  if (textLength === 0) errors.text = REVIEW_MESSAGES.textRequired;
  else if (textLength < REVIEW_TEXT_MIN) errors.text = REVIEW_MESSAGES.textShort;
  else if (textLength > REVIEW_TEXT_MAX) errors.text = REVIEW_MESSAGES.textLong;

  if (!values.consent) errors.consentToPublish = REVIEW_MESSAGES.consent;
  if (!values.turnstileToken) errors.turnstileToken = REVIEW_MESSAGES.turnstile;

  return errors;
}

/** Why a review link cannot be used. `unavailable` = the CRM could not be asked (not the visitor's fault). */
export type ReviewLinkProblem = 'used' | 'expired' | 'revoked' | 'not_found' | 'unavailable';

/** A token looks like one the CRM issues (URL-safe, sensible length) — anything else is not sent to the CRM at all. */
export function isPlausibleReviewToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{16,200}$/.test(token);
}
