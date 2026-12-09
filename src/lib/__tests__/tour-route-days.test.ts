import { crmTourDetailSchema } from '@/server/crm/schemas';
import { SAMPLE_ROUTE, withSampleRoute } from '@/server/tours/sample-tour-route';
import type { CrmTourDetail } from '@/server/crm/types';

import { dayCardContent, durationWithSlash, routeNightsLine } from '../tour-detail';

/** Round 8 — the CRM `route` field, the price card's lines and the day card chips. */

const day = (detail: string, extra: Partial<{ from: string; to: string; mode: string; meals: string }> = {}) => ({ day: 1, title: 'T', detail, ...extra });

describe('price card lines', () => {
  it('nights per place, only for stops with nights, in route order', () => {
    expect(routeNightsLine([{ place: 'Gandhinagar', nights: null }, { place: 'Shimla', nights: 2 }, { place: 'Kasol', nights: 1 }, { place: 'Manali', nights: 0 }, { place: 'Manali', nights: 2 }])).toBe('Shimla 2N · Kasol 1N · Manali 2N');
    expect(routeNightsLine([{ place: 'Gandhinagar', nights: null }, { place: 'Jammu', nights: null }])).toBe('');
    expect(routeNightsLine([])).toBe('');
  });

  it('duration as "10 Days / 9 Nights"', () => {
    expect(durationWithSlash(10, 9)).toBe('10 Days / 9 Nights');
    expect(durationWithSlash(1, 1)).toBe('1 Day / 1 Night');
  });
});

describe('dayCardContent', () => {
  it('route chip from the day fields, with the mode when there is one; none without from and to', () => {
    expect(dayCardContent(day('x', { from: 'Gandhinagar', to: 'Chandigarh', mode: 'Train' })).leg).toBe('Gandhinagar → Chandigarh · Train');
    expect(dayCardContent(day('x', { from: 'Chandigarh', to: 'Shimla' })).leg).toBe('Chandigarh → Shimla');
    expect(dayCardContent(day('x', { from: 'Chandigarh', mode: 'Bus' })).leg).toBeNull();
    expect(dayCardContent(day('x')).leg).toBeNull();
  });

  it('meals from the field: with meals, and "No" as no meals; the text is left alone', () => {
    expect(dayCardContent(day('Text.\nMeals : Dinner.', { meals: 'Lunch & Dinner' }))).toEqual({
      detail: 'Text.\nMeals : Dinner.',
      leg: null,
      meals: { text: 'Lunch & Dinner', hasMeals: true, source: 'field' },
    });
    expect(dayCardContent(day('Text.', { meals: 'No' })).meals).toEqual({ text: 'No meals', hasMeals: false, source: 'field' });
  });

  it('meals fallback: a "Meals :" line becomes the chip and leaves the paragraph', () => {
    expect(dayCardContent(day('After breakfast, visit Kufri.\nMeals : Breakfast & Dinner.'))).toEqual({
      detail: 'After breakfast, visit Kufri.',
      leg: null,
      meals: { text: 'Breakfast & Dinner', hasMeals: true, source: 'fallback' },
    });
    expect(dayCardContent(day('We depart.\nMeals : No\nOvernight train.'))).toEqual({
      detail: 'We depart.\nOvernight train.',
      leg: null,
      meals: { text: 'No meals', hasMeals: false, source: 'fallback' },
    });
  });

  it('no meals field and no "Meals :" line: no chip, text unchanged', () => {
    expect(dayCardContent(day('Mealtime is flexible.\nMeals :'))).toEqual({ detail: 'Mealtime is flexible.\nMeals :', leg: null, meals: null });
  });
});

const CRM_TOUR = {
  slug: 's',
  name: 'N',
  category: 'Adventure',
  shortDescription: '',
  coverImageUrl: '',
  price: null,
  durationDays: 2,
  durationNights: 1,
  departureCity: null,
  primaryPlace: null,
  nextDeparture: null,
  hasBrochure: false,
  description: '',
  itinerary: [{ day: 1, title: 'A', detail: 'B' }],
  brochureUrl: null,
};

describe('CRM schema: route and day fields (CRM not deployed yet)', () => {
  it('a missing or null route is [] and the day fields are ""', () => {
    for (const route of [undefined, null, 'nonsense']) {
      const tour = crmTourDetailSchema.parse({ ...CRM_TOUR, route });
      expect(tour.route).toEqual([]);
      expect(tour.itinerary[0]).toEqual({ day: 1, title: 'A', detail: 'B', from: '', to: '', mode: '', meals: '' });
    }
  });

  it('keeps valid stops in order and drops malformed ones without failing the tour', () => {
    const tour = crmTourDetailSchema.parse({
      ...CRM_TOUR,
      route: [{ place: 'Ahmedabad' }, { place: 'Srinagar', nights: 3 }, { nights: 2 }, { place: '  ' }, { place: 'Gulmarg', nights: -1 }, 'x', { place: ' Pahalgam ', nights: null }],
    });
    expect(tour.route).toEqual([
      { place: 'Ahmedabad', nights: null },
      { place: 'Srinagar', nights: 3 },
      { place: 'Pahalgam', nights: null },
    ]);
  });
});

describe('sample route fixture', () => {
  const env = process.env as Record<string, string | undefined>;
  const tour = { ...crmTourDetailSchema.parse({ ...CRM_TOUR, slug: 'shimla-manali-kasol-tour-package' }) } as CrmTourDetail;
  afterEach(() => {
    delete env.USE_FIXTURES;
  });

  it('only with USE_FIXTURES=1, only for the sample tour, never over a CRM route', () => {
    expect(withSampleRoute(tour).route).toEqual([]);
    env.USE_FIXTURES = '1';
    expect(withSampleRoute(tour).route).toEqual(SAMPLE_ROUTE);
    expect(withSampleRoute(tour).itinerary[0]).toMatchObject({ from: 'Gandhinagar', to: 'Chandigarh', mode: 'Train' });
    expect(withSampleRoute({ ...tour, slug: 'other' }).route).toEqual([]);
    const own = [{ place: 'A', nights: 1 }, { place: 'B', nights: null }];
    expect(withSampleRoute({ ...tour, route: own }).route).toBe(own);
  });

  it('never in production', () => {
    env.USE_FIXTURES = '1';
    const before = env.NODE_ENV;
    env.NODE_ENV = 'production';
    try {
      expect(withSampleRoute(tour).route).toEqual([]);
    } finally {
      env.NODE_ENV = before;
    }
  });
});
