/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from 'react-dom/server.node';

import { FakeCrmServer } from '@/server/crm/test-support/fake-crm-server';
import type { CrmDeparturesTourCard, CrmTourCard } from '@/server/crm/types';

import GroupToursPage from '../group-tours/page';
import HomePage from '../page';
import TourPackagesPage from '../tour-packages/page';

/**
 * Release-blocker report (2026-11-22): locally no tour cards rendered anywhere.
 * The cause was the local server pointed at a mock CRM with no tours, not the
 * code. This test is the guard the report asked for: when the CRM returns
 * tours, every page that lists tours must render a card for each of them, so
 * a code change that silently renders zero cards fails here.
 *
 * The tours mirror the shape of the live CRM's six published tours (one
 * International, five domestic). Names are fake.
 */

jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: jest.fn(), openBrochure: jest.fn(), close: jest.fn() }),
}));

jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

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

function tour(slug: string, category: CrmTourCard['category']): CrmTourCard {
  return {
    slug,
    name: `Test tour ${slug}`,
    category,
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
}

const INTERNATIONAL = [tour('intl-one', 'International')];
const DOMESTIC = [
  tour('dom-one', 'Spiritual'),
  tour('dom-two', 'Adventure'),
  tour('dom-three', 'Group'),
  tour('dom-four', 'Family'),
  tour('dom-five', 'Spiritual'),
];
const ALL_TOURS = [...INTERNATIONAL, ...DOMESTIC];

/** The part of the page from a test id to the end of its section. */
function sectionOf(html: string, testId: string): string {
  const start = html.indexOf(`data-testid="${testId}"`);
  if (start === -1) return '';
  const end = html.indexOf('</section>', start);
  return html.slice(start, end === -1 ? undefined : end);
}

/** Distinct tour cards, counted by their link to the tour's page. */
function cardSlugs(html: string): string[] {
  return [...new Set([...html.matchAll(/href="\/tour-packages\/([a-z0-9-]+)"/g)].map((match) => match[1]))].sort();
}

const slugsOf = (tours: CrmTourCard[]) => tours.map((t) => t.slug).sort();

describe('pages render a card for every tour the CRM returns', () => {
  it('home: Explore India has the 5 domestic tours and Explore International has the International one', async () => {
    server.setState({ tours: ALL_TOURS });

    const html = renderToStaticMarkup(await HomePage());

    expect(cardSlugs(sectionOf(html, 'popular-destinations-grid'))).toEqual(slugsOf(DOMESTIC));
    expect(cardSlugs(sectionOf(html, 'section-6b-destinations'))).toEqual(slugsOf(INTERNATIONAL));
  });

  it('/tour-packages: both sections, with every tour', async () => {
    server.setState({ tours: ALL_TOURS });

    const html = renderToStaticMarkup(await TourPackagesPage({ searchParams: Promise.resolve({}) }));

    expect(html).not.toContain('data-testid="packages-empty"');
    expect(cardSlugs(sectionOf(html, 'packages-india'))).toEqual(slugsOf(DOMESTIC));
    expect(cardSlugs(sectionOf(html, 'packages-international'))).toEqual(slugsOf(INTERNATIONAL));
  });

  it('/group-tours: every Group departure the CRM returns', async () => {
    const departures: CrmDeparturesTourCard[] = ['group-one', 'group-two'].map((slug) => ({
      ...tour(slug, 'Group'),
      departureDate: '2026-12-10',
    }));
    server.setState({ departures: { departures, months: [] } });

    const html = renderToStaticMarkup(await GroupToursPage({ searchParams: Promise.resolve({}) }));

    for (const d of departures) expect(html).toContain(d.name);
  });
});
