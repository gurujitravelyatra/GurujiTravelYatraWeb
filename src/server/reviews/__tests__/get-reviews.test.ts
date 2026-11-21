/**
 * @jest-environment node
 */
import { FakeCrmServer, defaultFakeCrmState, type FakePublicReview } from '@/server/crm/test-support/fake-crm-server';

import { getReviews, getReviewsPage } from '../get-reviews';
import { SAMPLE_REVIEWS } from '../test-support/sample-reviews';

/** Round 6, Part 2 — reviews come from the CRM's approved list (the LOCAL fake CRM here). */

const server = new FakeCrmServer();
const env = process.env as Record<string, string | undefined>;
const original = { NODE_ENV: env.NODE_ENV, USE_FIXTURES: env.USE_FIXTURES, CRM_API_URL: env.CRM_API_URL, WEBSITE_API_KEY: env.WEBSITE_API_KEY };

function restore(name: keyof typeof original) {
  if (original[name] === undefined) delete env[name];
  else env[name] = original[name];
}

function crmReview(n: number, overrides: Partial<FakePublicReview> = {}): FakePublicReview {
  return {
    id: `r${n}`,
    displayName: `Test Name ${n}`,
    tripName: 'Test Trip',
    rating: 5,
    text: 'Test review text that is long enough to be a review.',
    photos: [`https://media.example.test/reviews/${n}.jpg`],
    initial: 'T',
    submittedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

beforeAll(() => server.start());
afterAll(() => server.stop());
beforeEach(() => {
  server.resetState();
  delete env.USE_FIXTURES;
  env.CRM_API_URL = server.url;
  env.WEBSITE_API_KEY = defaultFakeCrmState().websiteApiKey;
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  (Object.keys(original) as Array<keyof typeof original>).forEach(restore);
  jest.restoreAllMocks();
});

describe('getReviews() / getReviewsPage()', () => {
  it('maps the CRM approved reviews to the site model', async () => {
    server.setState({ publicReviews: [crmReview(1, { rating: 4, photos: ['https://media.example.test/a.jpg', 'https://media.example.test/b.jpg'] })] });
    await expect(getReviews()).resolves.toEqual([
      {
        id: 'r1',
        name: 'Test Name 1',
        tripName: 'Test Trip',
        rating: 4,
        text: 'Test review text that is long enough to be a review.',
        photos: ['https://media.example.test/a.jpg', 'https://media.example.test/b.jpg'],
        initial: 'T',
        submittedAt: '2026-11-01T10:00:00.000Z',
      },
    ]);
  });

  it('returns no reviews when the CRM has none approved (the home section then hides)', async () => {
    await expect(getReviews()).resolves.toEqual([]);
  });

  it('a CRM failure is "no reviews", never a thrown error', async () => {
    server.setState({ publicReviews: [crmReview(1)], forceUnrecognisedErrorBody: true });
    await expect(getReviews()).resolves.toEqual([]);
  });

  it('drops an item missing required fields, and any photo that is not an http(s) address', async () => {
    server.setState({
      publicReviews: [
        crmReview(1, { photos: ['javascript:alert(1)', 'https://media.example.test/ok.jpg'] }),
        { ...crmReview(2), text: undefined as unknown as string },
      ],
    });
    const reviews = await getReviews();
    expect(reviews.map((review) => review.id)).toEqual(['r1']);
    expect(reviews[0].photos).toEqual(['https://media.example.test/ok.jpg']);
  });

  it('pages with the CRM cursor', async () => {
    server.setState({ publicReviews: Array.from({ length: 5 }, (_, i) => crmReview(i + 1)) });
    const first = await getReviewsPage({ limit: 2 });
    expect(first.reviews.map((review) => review.id)).toEqual(['r1', 'r2']);
    expect(first.nextCursor).toBe('2');
    const last = await getReviewsPage({ limit: 4, cursor: first.nextCursor });
    expect(last.reviews.map((review) => review.id)).toEqual(['r3', 'r4', 'r5']);
    expect(last.nextCursor).toBeNull();
  });

  it('never returns the samples in production, even with USE_FIXTURES=1', async () => {
    env.NODE_ENV = 'production';
    env.USE_FIXTURES = '1';
    server.setState({ publicReviews: [crmReview(1)] });
    expect((await getReviews()).map((review) => review.id)).toEqual(['r1']);
  });

  it('returns the clearly fake samples only with USE_FIXTURES=1 outside production, paged', async () => {
    env.USE_FIXTURES = '1';
    const first = await getReviewsPage({ limit: 12 });
    expect(first.reviews).toEqual(SAMPLE_REVIEWS.slice(0, 12));
    expect(first.nextCursor).toBe('12');
    expect((await getReviewsPage({ limit: 12, cursor: '12' })).nextCursor).toBeNull();
  });

  it('labels every sample as a sample', () => {
    for (const review of SAMPLE_REVIEWS) {
      expect(review.name).toMatch(/^Sample Reviewer \d+$/);
      expect(review.tripName).toMatch(/^Sample trip/);
      expect(review.text).toMatch(/sample review text/i);
    }
  });
});
