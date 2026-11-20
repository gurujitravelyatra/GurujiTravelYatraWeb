import type { Review } from '@/lib/reviews';

/**
 * CLEARLY FAKE sample reviews — for screenshots and unit tests ONLY.
 * Loaded by `getReviews()` only when USE_FIXTURES=1 outside a production
 * build. None of these are real people, trips, photos or ratings.
 */

/** A flat placeholder picture that says what it is — never a tour image or a stock photo. */
function samplePicture(label: string, from: string, to: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="514" height="326" viewBox="0 0 514 326"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="514" height="326" fill="url(#g)"/><text x="257" y="172" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const LONG_TEXT =
  'Sample review text. This placeholder is long on purpose, so the card has to cut it off after four lines and show the Read more button. ' +
  'It is not a real review. The full text opens in the review window, where all of it can be read without being cut off.';

export const SAMPLE_REVIEWS: Review[] = [
  {
    id: 'sample-1',
    name: 'Sample Reviewer 1',
    tripName: 'Sample trip',
    rating: 5,
    text: LONG_TEXT,
    photoUrl: samplePicture('Sample photo 1', '#7F1216', '#B91C1C'),
    avatarUrl: samplePicture('S1', '#57534E', '#A8A29E'),
    date: '2026-01-01',
    source: 'manual',
  },
  {
    id: 'sample-2',
    name: 'Sample Reviewer 2',
    tripName: 'Sample trip',
    rating: 4,
    text: 'Short sample review text. Not a real review.',
    date: '2026-01-02',
    source: 'manual',
  },
  {
    id: 'sample-3',
    name: 'Sample Reviewer 3',
    tripName: 'Sample trip with a very long name that has to be cut off',
    rating: 5,
    text: LONG_TEXT,
    photoUrl: samplePicture('Sample photo 3', '#0F766E', '#14B8A6'),
    date: '2026-01-03',
    source: 'manual',
  },
  {
    id: 'sample-4',
    name: 'Sample Reviewer 4',
    tripName: 'Sample trip',
    rating: 3,
    text: LONG_TEXT,
    date: '2026-01-04',
    source: 'manual',
  },
  {
    id: 'sample-5',
    name: 'Sample Reviewer 5',
    tripName: 'Sample trip',
    rating: 5,
    text: 'Sample review text, two short lines. Not a real review.',
    photoUrl: samplePicture('Sample photo 5', '#1E40AF', '#3B82F6'),
    date: '2026-01-05',
    source: 'manual',
  },
  {
    id: 'sample-6',
    name: 'Sample Reviewer 6',
    tripName: 'Sample trip',
    rating: 4,
    text: LONG_TEXT,
    photoUrl: samplePicture('Sample photo 6', '#854D0E', '#CA8A04'),
    date: '2026-01-06',
    source: 'manual',
  },
];
