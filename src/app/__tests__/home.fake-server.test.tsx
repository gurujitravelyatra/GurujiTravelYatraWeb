/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from 'react-dom/server.node';

import { FakeCrmServer, defaultFakeCrmState } from '@/server/crm/test-support/fake-crm-server';
import type { CrmPlace, CrmTourCard } from '@/server/crm/types';

import HomePage from '../page';

/**
 * Production incident 2026-10-27, Bug 1: `/` returned a real HTTP 500
 * against the real deployed CRM. Root cause, confirmed: `GET /public/tours`
 * returned a tour with `"primaryPlace": null` — a real, healthy CRM state
 * the contract document's own examples never show — and `PackageCard`
 * (rendered on this page's Popular Destinations grid) read
 * `tour.primaryPlace.name` unconditionally. This reproduces the exact real
 * payload against the fake server and proves the page survives it.
 */

jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: jest.fn(), openBrochure: jest.fn(), close: jest.fn() }),
}));

jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

// `TripFinderBar` ('use client') calls useRouter() — outside a real App
// Router context (this test calls the page function directly, no real
// Next render tree), that throws. Same reason `tour-packages-list.fake-
// server.test.tsx` mocks this for the Trip Finder.
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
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

/** The EXACT real production tour payload reported in the incident — `primaryPlace: null`, included. */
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

describe('/ against the real-shaped (sparse) fake CRM payloads', () => {
  it('renders successfully with a tour whose primaryPlace is null, instead of 500ing', async () => {
    server.setState({
      tours: [REAL_SPARSE_TOUR],
      site: { ...defaultFakeCrmState().site, settings: { ...defaultFakeCrmState().site.settings, heroHeadline: 'test' } },
    });

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    expect(html).toContain('A Real Tour');
    expect(html).toContain('test');
  });

  it('renders no Reviews section — there is no real review source yet (round 5, part 6)', async () => {
    server.setState({ tours: [REAL_SPARSE_TOUR] });

    const html = renderToStaticMarkup(await HomePage());

    expect(html).not.toContain('section-reviews');
    expect(html).not.toContain('Sample Reviewer');
  });

  it('Round 6: shows the Reviews section when the CRM has approved reviews, with View All linking to /reviews', async () => {
    server.setState({
      publicReviews: [
        {
          id: 'r1',
          displayName: 'Test Name',
          tripName: 'Test Trip',
          rating: 5,
          text: 'Test review text that is long enough to be a review.',
          photos: [],
          initial: 'T',
          submittedAt: '2026-11-01T10:00:00.000Z',
        },
      ],
    });

    const html = renderToStaticMarkup(await HomePage());

    expect(html).toContain('data-testid="section-reviews"');
    expect(html).toContain('Test Name');
    expect(html).toMatch(/<a(?=[^>]*data-testid="reviews-view-all")[^>]*href="\/reviews"/);
  });

  it('renders successfully with absolutely everything empty/null (the fully-sparse case)', async () => {
    server.setState({
      tours: [],
      places: [],
      site: defaultFakeCrmState().site,
    });

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    // No crash is the primary assertion; the stats band specifically must
    // not render at all when every figure label is null (bug report's own
    // explicit example of "hide the section, don't show a blank one").
    expect(html).not.toContain('section-11-stats');
  });

  /**
   * Brief §C2 (2026-11-14): this rail (`DestinationsRail`) now reads real
   * International tours, not places — this test was written against the
   * old place-based rail and is now about the route marquee, which still
   * filters places by `liveTourCount > 0` the same way it always did.
   */
  it('a place with zero live tours does not crash the route marquee', async () => {
    const sparsePlace: CrmPlace = {
      name: 'Kedarnath',
      slug: 'kedarnath',
      region: 'Uttarakhand',
      description: '',
      imageUrl: 'https://media.gurujitravelyatra.com/place-images/kedarnath.webp',
      showInCustomBuilder: true,
      liveTourCount: 0,
    };
    server.setState({ places: [sparsePlace] });

    const element = await HomePage();
    // Brief §B item 3 (2026-11-14): the Trip Finder's destination
    // `<datalist>` legitimately suggests EVERY real CRM place regardless of
    // live-tour count (typing a zero-live-tour name is exactly what the
    // "let's design one for you" fallback is for) — strip it out before
    // asserting, since this test is specifically about the PROMOTIONAL
    // route marquee, a different rule for a different purpose.
    const html = renderToStaticMarkup(element).replace(/<datalist[\s\S]*?<\/datalist>/g, '');

    // The route marquee DOES filter to liveTourCount > 0 (a real,
    // legitimate design choice — "only promote destinations you can
    // actually book right now"), unlike the customize-tours builder grid,
    // which must not filter by it at all. A zero-live-tour place is
    // correctly absent HERE without that absence being a crash.
    expect(html).not.toContain('Kedarnath');
  });

  /**
   * Production incident (2026-10-28, round 2): a tour card's real R2
   * `coverImageUrl` (present in the page's own HTML, loads fine from R2)
   * still rendered the `PhotoPlaceholder` placeholder box — the host check
   * in `cloudinary-url.ts` rejected it regardless of how
   * `NEXT_PUBLIC_MEDIA_HOST` was configured in this environment. Pinned
   * against the real tour CARD (`PackageCard`, Popular Destinations grid),
   * not just the predicate unit-tested in `safe-media-url.test.ts`.
   */
  it('renders a tour card\'s real R2 cover image as an <img>, not the placeholder box — round 2', async () => {
    server.setState({
      tours: [REAL_SPARSE_TOUR],
      site: defaultFakeCrmState().site,
    });

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    expect(html).toContain(`src="${REAL_SPARSE_TOUR.coverImageUrl}"`);
    expect(html).not.toContain(`Image placeholder — ${REAL_SPARSE_TOUR.name}`);
  });

  /**
   * Same incident, the Hero section's background — `site.images.
   * HERO_BACKGROUND[0].url`, routed through the exact same
   * `PhotoPlaceholder` component. The hero background and the card grid
   * share this one component, so a fix that only covered cards without
   * covering this would leave the hero broken.
   */
  it('renders the Hero background as an <img>, not the placeholder box — round 2', async () => {
    server.setState({
      site: {
        ...defaultFakeCrmState().site,
        images: {
          ...defaultFakeCrmState().site.images,
          HERO_BACKGROUND: [{ url: 'https://media.gurujitravelyatra.com/site-images/hero.webp', alt: '' }],
        },
      },
    });

    const element = await HomePage();
    const html = renderToStaticMarkup(element);

    expect(html).toContain('src="https://media.gurujitravelyatra.com/site-images/hero.webp"');
    expect(html).not.toContain('Image placeholder — Himalayan landscape');
  });

  /**
   * Brief §C1/C2 (2026-11-14): Popular Destinations shows DOMESTIC tours
   * only (not categorised International) and "Explore Destinations" now
   * shows the real International tours themselves.
   */
  describe('domestic vs international split (brief §C2)', () => {
    const INTERNATIONAL_TOUR: CrmTourCard = {
      ...REAL_SPARSE_TOUR,
      slug: 'international-tour',
      name: 'An International Tour',
      category: 'International',
    };

    it('excludes an International tour from Popular Destinations', async () => {
      server.setState({ tours: [REAL_SPARSE_TOUR, INTERNATIONAL_TOUR] });

      const html = renderToStaticMarkup(await HomePage());

      // Both sections render on the same page and the International tour
      // legitimately appears in the OTHER one (Explore Destinations, see
      // the next test) — slice out just the Popular Destinations section
      // (it always renders before Explore Destinations in page.tsx) so
      // this assertion can't pass by accident from that second, correct
      // appearance.
      const popularSectionHtml = html.slice(
        html.indexOf('data-testid="popular-destinations-grid"'),
        html.indexOf('data-testid="section-6b-destinations"')
      );
      expect(popularSectionHtml).toContain('A Real Tour');
      expect(popularSectionHtml).not.toContain('An International Tour');
    });

    it('shows a real International tour in the Explore Destinations rail', async () => {
      server.setState({ tours: [REAL_SPARSE_TOUR, INTERNATIONAL_TOUR] });

      const html = renderToStaticMarkup(await HomePage());

      expect(html).toContain('An International Tour');
    });

    it('hides the Explore Destinations section entirely when there are no International tours', async () => {
      server.setState({ tours: [REAL_SPARSE_TOUR] });

      const html = renderToStaticMarkup(await HomePage());

      expect(html).not.toContain('section-6b-destinations');
    });
  });
});
