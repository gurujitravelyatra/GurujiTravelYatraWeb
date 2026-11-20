import { getReviews } from '../get-reviews';
import { SAMPLE_REVIEWS } from '../test-support/sample-reviews';

describe('Round 5, Part 6 — getReviews()', () => {
  const env = process.env as Record<string, string | undefined>;
  const original = { NODE_ENV: env.NODE_ENV, USE_FIXTURES: env.USE_FIXTURES };
  afterEach(() => {
    env.NODE_ENV = original.NODE_ENV;
    if (original.USE_FIXTURES === undefined) delete env.USE_FIXTURES;
    else env.USE_FIXTURES = original.USE_FIXTURES;
  });

  it('returns no reviews by default — there is no real review source yet', async () => {
    delete env.USE_FIXTURES;
    await expect(getReviews()).resolves.toEqual([]);
  });

  it('never returns the samples in production, even with USE_FIXTURES=1', async () => {
    env.NODE_ENV = 'production';
    env.USE_FIXTURES = '1';
    await expect(getReviews()).resolves.toEqual([]);
  });

  it('returns the clearly fake samples only with USE_FIXTURES=1 outside production', async () => {
    env.USE_FIXTURES = '1';
    await expect(getReviews()).resolves.toBe(SAMPLE_REVIEWS);
  });

  it('labels every sample as a sample', () => {
    for (const review of SAMPLE_REVIEWS) {
      expect(review.name).toMatch(/^Sample Reviewer \d+$/);
      expect(review.tripName).toMatch(/^Sample trip/);
      expect(review.text).toMatch(/sample review text/i);
    }
  });
});
