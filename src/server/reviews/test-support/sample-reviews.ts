import type { Review } from '@/lib/reviews';

/**
 * CLEARLY FAKE sample reviews — for screenshots and unit tests ONLY.
 * Loaded by `getReviews()`/`getReviewsPage()` only when USE_FIXTURES=1
 * outside a production build. None of these are real people, trips, photos
 * or ratings.
 */

/** A flat placeholder picture that says what it is — never a tour image or a stock photo. */
function samplePicture(label: string, from: string, to: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="514" height="326" viewBox="0 0 514 326"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="514" height="326" fill="url(#g)"/><text x="257" y="172" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const LONG_TEXT =
  'Sample review text. This placeholder is long on purpose, so the card has to cut it off after four lines and show the Read more button. ' +
  'It is not a real review. The full text opens in the review window, where all of it can be read without being cut off.';
const SHORT_TEXT = 'Short sample review text. Not a real review.';

const COLOURS: Array<[string, string]> = [
  ['#7F1216', '#B91C1C'],
  ['#0F766E', '#14B8A6'],
  ['#1E40AF', '#3B82F6'],
  ['#854D0E', '#CA8A04'],
  ['#6B21A8', '#A855F7'],
];

/** 14 samples: enough for /reviews to need "Load more". Every third has no photo; some have several. */
export const SAMPLE_REVIEWS: Review[] = Array.from({ length: 14 }, (_, index) => {
  const n = index + 1;
  const photoCount = n % 3 === 2 ? 0 : n % 4 === 1 ? 3 : 1;
  return {
    id: `sample-${n}`,
    name: `Sample Reviewer ${n}`,
    tripName: n === 3 ? 'Sample trip with a very long name that has to be cut off' : 'Sample trip',
    rating: [5, 4, 5, 3, 5][index % 5],
    text: n % 2 === 0 ? SHORT_TEXT : LONG_TEXT,
    photos: Array.from({ length: photoCount }, (_, p) => samplePicture(`Sample photo ${n}${photoCount > 1 ? `.${p + 1}` : ''}`, ...COLOURS[(index + p) % COLOURS.length])),
    initial: 'S',
    submittedAt: `2026-01-${String(n).padStart(2, '0')}T10:00:00.000Z`,
  };
});
