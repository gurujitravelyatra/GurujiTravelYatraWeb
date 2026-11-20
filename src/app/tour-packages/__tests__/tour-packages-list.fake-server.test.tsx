/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from 'react-dom/server.node';

import { FakeCrmServer, defaultFakeCrmState } from '@/server/crm/test-support/fake-crm-server';
import type { CrmTourCard } from '@/server/crm/types';

import TourPackagesPage from '../page';

/**
 * Production incident 2026-10-27, Bug 1: `/tour-packages` showed the
 * client error screen "This page couldn't load" against the real deployed
 * CRM. Same root cause as `/` (`PackageCard`'s unguarded
 * `tour.primaryPlace.name`, since this page rendered the exact same card) — reproduced here against this page specifically, plus the
 * other real-shaped sparse conditions reported: empty departures, exactly
 * one category.
 */

jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: jest.fn(), openBrochure: jest.fn(), close: jest.fn() }),
}));

jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

// The Trip Finder ('use client') calls useRouter() —
// outside a real App Router context (this test calls the page function
// directly, no real Next render tree), those throw, which the page's own
// <Suspense fallback={null}> then swallows into its fallback — a TESTING
// artefact, not a real app behaviour, and why the catalogue silently
// disappeared on first write of this test.
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const server = new FakeCrmServer();
const originalApiUrl = process.env.CRM_API_URL;

beforeAll(async () => {
  await server.start();
});

afterAll(async () => {
  await server.stop();
});

beforeEach(() => {
  server.resetState();
  process.env.CRM_API_URL = server.url;
});

afterEach(() => {
  if (originalApiUrl === undefined) delete process.env.CRM_API_URL;
  else process.env.CRM_API_URL = originalApiUrl;
});

function emptySearchParams() {
  return Promise.resolve({});
}

const REAL_SPARSE_TOUR: CrmTourCard = {
  slug: 'real-tour',
  name: 'A Real Tour',
  category: 'Adventure',
  shortDescription: 'A description.',
  coverImageUrl: 'https://media.gurujitravelyatra.com/tour-images/abc.jpg',
  price: { amount: 10000, currency: 'INR' },
  durationDays: 6,
  durationNights: 5,
  departureCity: null,
  primaryPlace: null,
  nextDeparture: null,
  hasBrochure: true,
};

describe('/tour-packages against the real-shaped (sparse) fake CRM payloads', () => {
  it('renders successfully with a tour whose primaryPlace is null, instead of the client error screen', async () => {
    server.setState({
      tours: [REAL_SPARSE_TOUR],
      categories: [{ category: 'Adventure', count: 1 }],
      departures: { departures: [], months: [] },
      places: [],
    });

    const element = await TourPackagesPage({ searchParams: emptySearchParams() });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('A Real Tour');
  });

  it('renders successfully with exactly one category and zero departures/places', async () => {
    server.setState({
      tours: [REAL_SPARSE_TOUR],
      categories: [{ category: 'Adventure', count: 1 }],
      departures: { departures: [], months: [] },
      places: [],
    });

    const element = await TourPackagesPage({ searchParams: emptySearchParams() });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('Adventure');
  });

  it('renders successfully with absolutely everything empty (the fully-sparse case)', async () => {
    server.setState({
      tours: [],
      categories: [],
      departures: { departures: [], months: [] },
      places: [],
      site: defaultFakeCrmState().site,
    });

    const element = await TourPackagesPage({ searchParams: emptySearchParams() });
    const html = renderToStaticMarkup(element);

    expect(html).toContain('No tours match this search yet.');
  });
});

/**
 * Round 5 (2026-11-21), Part 5 — the page is two home-style rows under the
 * Trip Finder; the old filter panel and pagination are gone.
 */
describe('/tour-packages, round 5 part 5', () => {
  function tourNamed(slug: string, category: CrmTourCard['category'], placeSlug?: string): CrmTourCard {
    return { ...REAL_SPARSE_TOUR, slug, name: `Tour ${slug}`, category, primaryPlace: placeSlug ? { name: `Place ${placeSlug}`, slug: placeSlug } : null };
  }
  const params = (value: Record<string, string>) => Promise.resolve(value);
  const PLACES = [{ slug: 'manali', name: 'Manali', region: 'Himachal Pradesh', description: '', imageUrl: 'https://media.gurujitravelyatra.com/p.jpg', showInCustomBuilder: true, liveTourCount: 1 }];

  it('shows Explore India and Explore International rows with EVERY tour (no 12-card cap) and no old filter panel', async () => {
    const domestic = Array.from({ length: 15 }, (_, index) => tourNamed(`d${index}`, index % 2 ? 'Adventure' : 'Spiritual'));
    server.setState({ tours: [...domestic, tourNamed('i1', 'International'), tourNamed('i2', 'International')], places: [] });

    const html = renderToStaticMarkup(await TourPackagesPage({ searchParams: params({}) }));

    expect(html).toContain('data-testid="packages-india"');
    expect(html).toContain('data-testid="packages-international"');
    for (const tour of domestic) expect(html).toContain(tour.name);
    expect(html).toContain('Tour i1');
    expect(html).toContain('Tour i2');
    // The International tours are only in their own row.
    const india = html.slice(html.indexOf('data-testid="packages-india"'), html.indexOf('data-testid="packages-international"'));
    expect(india).not.toContain('Tour i1');
    // Old panel and pagination: gone.
    for (const text of ['DESTINATION TYPE', 'Destination type', 'TRAVEL CATEGORY', 'Travel category', 'pagination']) {
      expect(html).not.toContain(text);
    }
    expect(html).not.toMatch(/\d+ of \d+ journeys/);
    expect(html).not.toContain('data-testid="packages-active-filters"');
  });

  it('applies the URL filters, hides the row they rule out and says what is filtered with a Clear link', async () => {
    server.setState({
      tours: [tourNamed('a1', 'Adventure', 'manali'), tourNamed('a2', 'Adventure', 'goa'), tourNamed('i1', 'International', 'manali')],
      places: PLACES,
    });

    const html = renderToStaticMarkup(await TourPackagesPage({ searchParams: params({ category: 'Adventure', place: 'manali' }) }));

    expect(html).toContain('Tour a1');
    expect(html).not.toContain('Tour a2');
    expect(html).not.toContain('Tour i1');
    expect(html).not.toContain('data-testid="packages-international"');
    expect(html).toMatch(/Showing tours for <span[^>]*>Adventure · Manali<\/span>/);
    expect(html).toMatch(/<a[^>]*href="\/tour-packages"[^>]*>Clear<\/a>/);
  });

  it('shows only the International row for scope=international', async () => {
    server.setState({ tours: [tourNamed('d1', 'Spiritual'), tourNamed('i1', 'International')], places: [] });

    const html = renderToStaticMarkup(await TourPackagesPage({ searchParams: params({ scope: 'international' }) }));

    expect(html).toContain('data-testid="packages-international"');
    expect(html).not.toContain('data-testid="packages-india"');
    expect(html).not.toContain('Tour d1');
  });

  it('when nothing matches, offers a Customized Tour with the filters carried over', async () => {
    server.setState({ tours: [tourNamed('d1', 'Spiritual')], places: PLACES });

    const html = renderToStaticMarkup(
      await TourPackagesPage({ searchParams: params({ category: 'Adventure', place: 'manali', month: '2027-03', travellers: '3-4' }) })
    );

    expect(html).toContain('data-testid="packages-empty"');
    expect(html).not.toContain('data-testid="packages-india"');
    expect(html).toContain('href="/customize-tours?destination=Manali&amp;month=March&amp;travellers=3-4"');
  });
});
