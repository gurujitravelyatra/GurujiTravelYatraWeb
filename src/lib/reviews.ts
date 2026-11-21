/**
 * One customer review, as the Reviews section and /reviews show it. Every
 * review is REAL: written by a customer through their review link (or
 * entered by staff) and approved by the owner in the CRM. Mapped from
 * `GET /public/reviews` by `src/server/reviews/crm-reviews.ts`; there is no
 * review data in this codebase (the clearly fake samples are test-only).
 */
export interface Review {
  /** Stable id from the CRM, used as the list key. */
  id: string;
  /** The name the customer chose to show. */
  name: string;
  /** The trip the review is about ("Kedarnath Yatra"). */
  tripName: string;
  /** Whole stars, 1 to 5. */
  rating: number;
  text: string;
  /** Approved trip photos, in the owner's order. Cards show the first; none -> a cream quote block, never a tour or stock image. */
  photos: string[];
  /** The CRM's letter for the avatar circle; absent -> the first letter of `name`. */
  initial?: string;
  /** When the review was sent (ISO), if the CRM gives it. */
  submittedAt?: string;
}

/** 1-5 whole stars; anything else is clamped (never shows more than 5 or fewer than 1). */
export function clampRating(rating: number): number {
  return Math.min(5, Math.max(1, Math.round(Number.isFinite(rating) ? rating : 1)));
}

/** Avatar circle colours (white initial on each passes WCAG AA for large text). */
export const AVATAR_COLOURS = ['#B91C1C', '#7F1216', '#9A3412', '#166534', '#1E40AF', '#6B21A8', '#0F766E', '#854D0E'] as const;

/** The same name always gets the same colour. */
export function avatarColourFor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return AVATAR_COLOURS[hash % AVATAR_COLOURS.length];
}

/** The avatar letter: the CRM's initial when it gives one, else the first letter of the name ("?" for neither). */
export function initialOf(name: string, initial?: string): string {
  const first = (initial?.trim() || name.trim()).charAt(0);
  return first ? first.toLocaleUpperCase('en-IN') : '?';
}
