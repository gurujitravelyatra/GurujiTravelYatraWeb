import type { TripFinderTabKey } from '@/lib/trip-finder-tabs';

/**
 * Round 4 (2026-11-18), Part 8 — turning a listing page's URL filters into
 * the shared Trip Finder's prefill. Pure functions, no CRM calls.
 */

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** `2026-03` -> `March`; anything else -> `undefined`. */
export function monthNameFromKey(key: string | undefined): string | undefined {
  const match = key ? /^\d{4}-(\d{2})$/.exec(key) : null;
  const index = match ? Number(match[1]) - 1 : -1;
  return MONTH_NAMES[index];
}

const CATEGORY_TAB: Record<string, TripFinderTabKey> = {
  Spiritual: 'spiritual',
  Group: 'group',
  Family: 'family',
  Adventure: 'adventure',
};

/** The tab matching a /tour-packages `category` filter; `undefined` (first tab) for none or one without a tab (International). */
export function tabForCategory(category: string | undefined): TripFinderTabKey | undefined {
  return category ? CATEGORY_TAB[category] : undefined;
}

/** The same destination suggestions the home page offers: real CRM place names and their states, de-duplicated. */
export function destinationSuggestionsFrom(places: ReadonlyArray<{ name: string; region: string }>): string[] {
  return Array.from(new Set(places.flatMap((place) => [place.name, place.region])));
}
