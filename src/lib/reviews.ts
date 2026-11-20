/**
 * Round 5 (2026-11-21), Part 6 — one customer review, as the home page's
 * Reviews section shows it. Every review must be REAL (given by a customer
 * and approved by the owner); there is no review data in this codebase. See
 * `getReviews()` for where reviews come from.
 */
export type ReviewSource = 'crm' | 'google' | 'whatsapp' | 'manual';

export interface Review {
  /** Stable id from the source, used as the list key. */
  id: string;
  name: string;
  /** The trip the review is about ("Kedarnath Yatra"). */
  tripName: string;
  /** Whole stars, 1 to 5. */
  rating: number;
  text: string;
  /** A photo from the trip; absent -> the card shows a cream quote block, never a tour or stock image. */
  photoUrl?: string;
  /** The reviewer's own photo; absent -> a coloured circle with their first initial. */
  avatarUrl?: string;
  /** ISO date (`YYYY-MM-DD`) the review was given. */
  date: string;
  source: ReviewSource;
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

/** First letter of the name, upper-cased ("?" for an empty name). */
export function initialOf(name: string): string {
  const first = name.trim().charAt(0);
  return first ? first.toLocaleUpperCase('en-IN') : '?';
}
