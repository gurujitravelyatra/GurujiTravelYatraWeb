import type { CrmItineraryDay, CrmTourDetail, CrmTourRouteStop } from '@/server/crm/types';

/**
 * Round 8 (2026-12-10): a sample CRM `route` (and two sample day legs) so the
 * route strip, the price card's nights line and the day route chips can be
 * seen before the CRM ships those fields.
 *
 * ONLY with `USE_FIXTURES=1` outside a production build (same rule as the
 * sample reviews, `get-reviews.ts`; a production server started with
 * USE_FIXTURES refuses to start, `src/instrumentation.ts`). It never replaces
 * a route the CRM already sends.
 *
 * The values are Full Himchal's own CRM text: its inclusions say "(Shimla -
 * 2N / Kasol - 1N / Manali - 2N / Dalhousie - 2N / Amritsar - 1N)" and day 1
 * says "Train Journey : Gandhinagar → Chandigarh".
 */
const SAMPLE_SLUG = 'shimla-manali-kasol-tour-package';

export const SAMPLE_ROUTE: CrmTourRouteStop[] = [
  { place: 'Gandhinagar', nights: null },
  { place: 'Chandigarh', nights: null },
  { place: 'Shimla', nights: 2 },
  { place: 'Kasol', nights: 1 },
  { place: 'Manali', nights: 2 },
  { place: 'Dalhousie', nights: 2 },
  { place: 'Amritsar', nights: 1 },
  { place: 'Gandhinagar', nights: null },
];

const SAMPLE_DAY_LEGS: Record<number, Pick<CrmItineraryDay, 'from' | 'to' | 'mode'>> = {
  1: { from: 'Gandhinagar', to: 'Chandigarh', mode: 'Train' },
  2: { from: 'Chandigarh', to: 'Shimla', mode: '' },
};

export function fixturesEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.USE_FIXTURES === '1';
}

export function withSampleRoute(tour: CrmTourDetail): CrmTourDetail {
  if (!fixturesEnabled() || tour.slug !== SAMPLE_SLUG || tour.route.length > 0) return tour;
  return {
    ...tour,
    route: SAMPLE_ROUTE,
    itinerary: tour.itinerary.map((day) => (day.from || day.to ? day : { ...day, ...SAMPLE_DAY_LEGS[day.day] })),
  };
}
