/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from 'react-dom/server.node';
import { NextRequest } from 'next/server';

import { FakeCrmServer, defaultFakeCrmState, type FakePublicReview } from '@/server/crm/test-support/fake-crm-server';

import ReviewsPage, { metadata } from '../page';
import { GET } from '../../api/reviews/route';
import sitemap from '../../sitemap';

jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

/** Round 6, Part 3 — /reviews and its paging endpoint, against the LOCAL fake CRM only. */

const server = new FakeCrmServer();
const original = { url: process.env.CRM_API_URL, key: process.env.WEBSITE_API_KEY };

function crmReview(n: number): FakePublicReview {
  return {
    id: `r${n}`,
    displayName: `Test Name ${n}`,
    tripName: 'Test Trip',
    rating: 5,
    text: 'Test review text that is long enough to be a review.',
    photos: [],
    initial: 'T',
    submittedAt: '2026-11-01T10:00:00.000Z',
  };
}

beforeAll(() => server.start());
afterAll(() => server.stop());
beforeEach(() => {
  server.resetState();
  process.env.CRM_API_URL = server.url;
  process.env.WEBSITE_API_KEY = defaultFakeCrmState().websiteApiKey;
});
afterEach(() => {
  process.env.CRM_API_URL = original.url;
  if (original.key === undefined) delete process.env.WEBSITE_API_KEY;
  else process.env.WEBSITE_API_KEY = original.key;
});

describe('/reviews', () => {
  it('has its own title and description, and is in the sitemap', async () => {
    expect(metadata.title).toBe('Reviews');
    expect(metadata.description).toMatch(/Reviews from Guruji Travel Yatra travellers/);
    expect(metadata.alternates?.canonical).toBe('/reviews');
    expect((await sitemap()).map((entry) => entry.url)).toContain('http://localhost:3000/reviews');
  });

  it('shows the first 12 approved reviews and a "Load more" button when the CRM has more', async () => {
    server.setState({ publicReviews: Array.from({ length: 15 }, (_, i) => crmReview(i + 1)) });
    const html = renderToStaticMarkup(await ReviewsPage());
    expect(html.match(/data-testid="review-card"/g)).toHaveLength(12);
    expect(html).toContain('Test Name 12');
    expect(html).not.toContain('Test Name 13');
    expect(html).toContain('Load more reviews');
  });

  it('has no "Load more" when everything fits on the first page', async () => {
    server.setState({ publicReviews: [crmReview(1), crmReview(2)] });
    const html = renderToStaticMarkup(await ReviewsPage());
    expect(html.match(/data-testid="review-card"/g)).toHaveLength(2);
    expect(html).not.toContain('Load more reviews');
  });

  it('says plainly when there are no reviews yet', async () => {
    const html = renderToStaticMarkup(await ReviewsPage());
    expect(html).toContain('data-testid="reviews-empty"');
    expect(html).toContain('There are no reviews to show yet.');
    expect(html).not.toContain('data-testid="reviews-grid"');
  });

  it('GET /api/reviews?cursor= returns the next page and the cursor after it', async () => {
    server.setState({ publicReviews: Array.from({ length: 15 }, (_, i) => crmReview(i + 1)) });
    const response = await GET(new NextRequest('https://gurujitravelyatra.com/api/reviews?cursor=12'));
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.reviews.map((review: { id: string }) => review.id)).toEqual(['r13', 'r14', 'r15']);
    expect(data.nextCursor).toBeNull();

    const bad = await GET(new NextRequest('https://gurujitravelyatra.com/api/reviews?cursor=%3Cscript%3E'));
    expect(bad.status).toBe(400);
  });
});
