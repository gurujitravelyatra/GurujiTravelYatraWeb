import { renderToStaticMarkup } from 'react-dom/server.node';

import type { CrmTourDetail } from '@/server/crm/types';

import PackageDetailPage from '../[slug]/page';

/**
 * Round 7 — the redesigned tour page as a whole: section order (gallery,
 * header, route + mini navbar, content, inclusions, fares last), mini
 * navbar links only for sections that exist, and a sparse tour (no
 * tagline, no route, no tiers, no itinerary, one photo) rendering without
 * empty sections.
 */

jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: jest.fn(), openBrochure: jest.fn(), close: jest.fn() }),
}));

jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

const mockGetTourBySlug = jest.fn();
jest.mock('@/server/crm/client', () => ({
  getTourBySlug: (slug: string) => mockGetTourBySlug(slug),
  // Round 8: the page reads the site contact for the price card's WhatsApp and phone (null settings: our fallbacks).
  getSite: () => Promise.resolve({ settings: null }),
}));

const MEDIA = 'https://media.gurujitravelyatra.com/tour-images';

const FULL: CrmTourDetail = {
  slug: 'full-tour',
  name: 'Full Test Tour',
  category: 'Adventure',
  shortDescription: 'A tagline',
  coverImageUrl: `${MEDIA}/cover.jpg`,
  price: { amount: 17499, currency: 'INR' },
  durationDays: 3,
  durationNights: 2,
  departureCity: null,
  primaryPlace: null,
  nextDeparture: null,
  hasBrochure: true,
  description: 'About the tour.',
  highlights: [],
  itinerary: [
    { day: 1, title: 'Day one title', detail: 'One.' },
    { day: 2, title: 'Day two title', detail: 'Two.' },
  ],
  inclusions: ['Stay'],
  exclusions: ['Flights'],
  cancellationPolicy: '',
  gallery: Array.from({ length: 11 }, (_, index) => ({ url: `${MEDIA}/g${index}.jpg`, alt: '' })),
  brochureUrl: null,
  places: [
    { name: 'Jammu', slug: 'jammu' },
    { name: 'Srinagar', slug: 'srinagar' },
  ],
  route: [
    { place: 'Ahmedabad', nights: null },
    { place: 'Srinagar', nights: 3 },
    { place: 'Pahalgam', nights: 2 },
  ],
  pricingOptions: [{ label: 'Standard', note: '', price: { amount: 17499, currency: 'INR' } }],
  departures: [],
  seoTitle: 'full-tour',
  seoDescription: '',
};

const SPARSE: CrmTourDetail = {
  ...FULL,
  slug: 'sparse-tour',
  name: 'Sparse',
  shortDescription: '',
  description: '',
  itinerary: [],
  inclusions: [],
  exclusions: [],
  gallery: [],
  places: [],
  route: [],
  pricingOptions: [],
};

async function renderTour(tour: CrmTourDetail): Promise<string> {
  mockGetTourBySlug.mockResolvedValue({ status: 'found', tour });
  return renderToStaticMarkup(await PackageDetailPage({ params: Promise.resolve({ slug: tour.slug }), searchParams: Promise.resolve({}) }));
}

function order(html: string, markers: string[]): number[] {
  return markers.map((marker) => html.indexOf(marker));
}

describe('tour page layout (round 7)', () => {
  it('puts the sections in the new order, with fares last', async () => {
    const html = await renderTour(FULL);
    const positions = order(html, [
      'aria-label="Breadcrumb"',
      'data-testid="tour-gallery"',
      'data-testid="tour-header"',
      'data-testid="tour-route"',
      'data-testid="tour-section-nav"',
      'id="overview"',
      'id="itinerary"',
      'id="inclusions"',
      'id="fares"',
    ]);
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    // The old separate "Photos" section is gone; 12 photos means "+7" on the pill.
    expect(html).not.toContain('tour-gallery-heading');
    expect(html).toMatch(/Show all images.*\+7/);
  });

  it('links the mini navbar to each section that exists, plus Contact', async () => {
    const html = await renderTour(FULL);
    const nav = html.slice(html.indexOf('data-testid="tour-section-nav"'), html.indexOf('</nav>', html.indexOf('data-testid="tour-section-nav"')));
    expect([...nav.matchAll(/href="#([a-z]+)"/g)].map((match) => match[1])).toEqual(['overview', 'itinerary', 'inclusions', 'fares', 'contact']);
  });

  it('a sparse tour: no tagline, route, overview, itinerary, inclusions or fares, and only the Contact link', async () => {
    const html = await renderTour(SPARSE);
    for (const marker of ['data-testid="tour-tagline"', 'data-testid="tour-route"', 'id="overview"', 'id="itinerary"', 'id="inclusions"', 'id="fares"', 'fare-estimator']) {
      expect(html).not.toContain(marker);
    }
    const nav = html.slice(html.indexOf('data-testid="tour-section-nav"'));
    expect([...nav.slice(0, nav.indexOf('</nav>')).matchAll(/href="#([a-z]+)"/g)].map((match) => match[1])).toEqual(['contact']);
    // One photo: a single full-width tile, no pill.
    expect(html).toContain('col-span-4 row-span-2 rounded-3xl');
    expect(html).not.toContain('Show all images');
  });

  it('Round 8: the route strip is the CRM route field only, under the header and above the mini navbar', async () => {
    const html = await renderTour(FULL);
    const strip = html.slice(html.indexOf('data-testid="tour-route"'), html.indexOf('</ol>', html.indexOf('data-testid="tour-route"')));
    // Round 10: each stop's chip text, without the Start/End label above it.
    const chips = [...strip.matchAll(/data-testid="route-stop">([\s\S]*?)<\/li>/g)].map(([, stop]) => stop.replace(/<[^>]+>/g, ' ').replace(/\b(Start|End|Stop)\b|:/g, '').replace(/\s+/g, ' ').trim());
    expect(chips).toEqual(['Ahmedabad', 'Srinagar 3N', 'Pahalgam 2N']);
    // The tour's places (Jammu, Srinagar) are NOT used for the strip.
    expect(strip).not.toContain('Jammu');
    expect(html.indexOf('data-testid="tour-header"')).toBeLessThan(html.indexOf('data-testid="tour-route"'));
    expect(html.indexOf('data-testid="tour-route"')).toBeLessThan(html.indexOf('data-testid="tour-section-nav"'));
    // Round 10: only an empty route (CRM not deployed / not set) hides the strip.
    expect(await renderTour({ ...FULL, route: [] })).not.toContain('data-testid="tour-route"');
  });

  it('Round 8: the itinerary has two columns with the price card, sticky inside the itinerary section only', async () => {
    const html = await renderTour(FULL);
    const section = html.slice(html.indexOf('id="itinerary"'), html.indexOf('id="inclusions"'));
    expect(section).toContain('lg:grid-cols-[minmax(0,1fr)_340px]');
    expect(section).toMatch(/<aside[^>]*class="hidden min-w-0 lg:sticky lg:block lg:top-\[160px\]"[^>]*data-testid="tour-price-aside"/);
    expect(section).toContain('data-testid="tour-price-card"');
    expect(section).toContain('3 Days / 2 Nights');
    expect(section).toContain('Srinagar 3N · Pahalgam 2N');
    expect(section).toContain('href="tel:');
    expect(section).toMatch(/wa\.me\/[0-9]+\?text=Hello%2C%20I%20want%20details%20about%20the%20Full%20Test%20Tour%20tour\./);
  });

  it('Round 8: no itinerary days, no itinerary section, no price card, no "Itinerary" link', async () => {
    const html = await renderTour({ ...FULL, itinerary: [] });
    expect(html).not.toContain('id="itinerary"');
    expect(html).not.toContain('tour-price-card');
    expect(html).not.toContain('href="#itinerary"');
  });

  it('the page sits on the cream background', async () => {
    expect(await renderTour(FULL)).toMatch(/<div class="(?:[^"]* )?bg-redux-cream(?: [^"]*)?" data-testid="tour-page"/);
  });
});
