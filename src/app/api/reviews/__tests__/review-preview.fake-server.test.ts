/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { FakeCrmServer, defaultFakeCrmState } from '@/server/crm/test-support/fake-crm-server';
import { previewReviewLink } from '@/server/reviews/review-preview';

import { POST } from '../route';

/**
 * Local preview of the review flow (2026-11-25): preview links work ONLY
 * with USE_FIXTURES=1 outside production, and a preview submit never reaches
 * the CRM. The CRM here is the LOCAL fake server, so the "never" is checked.
 */

const server = new FakeCrmServer();
const env = process.env as Record<string, string | undefined>;
const original = { url: env.CRM_API_URL, key: env.WEBSITE_API_KEY, fixtures: env.USE_FIXTURES, nodeEnv: env.NODE_ENV };

beforeAll(() => server.start());
afterAll(() => server.stop());
beforeEach(() => {
  server.resetState();
  env.CRM_API_URL = server.url;
  env.WEBSITE_API_KEY = defaultFakeCrmState().websiteApiKey;
  env.USE_FIXTURES = '1';
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  for (const [name, value] of [
    ['CRM_API_URL', original.url],
    ['WEBSITE_API_KEY', original.key],
    ['USE_FIXTURES', original.fixtures],
    ['NODE_ENV', original.nodeEnv],
  ] as const) {
    if (value === undefined) delete env[name];
    else env[name] = value;
  }
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function request(token: string): NextRequest {
  const form = new FormData();
  form.set('token', token);
  form.set('displayName', 'Sample');
  form.set('rating', '5');
  form.set('text', 'A sample review that is comfortably longer than thirty characters.');
  form.set('consentToPublish', 'true');
  form.set('turnstileToken', 'test-turnstile-token');
  return new NextRequest('http://127.0.0.1/api/reviews', { method: 'POST', body: form });
}

describe('review flow preview links', () => {
  it('with USE_FIXTURES=1: a sample booking, "used", "expired", and "not valid" for anything else', async () => {
    await expect(previewReviewLink('preview-valid')).resolves.toEqual({
      status: 'valid',
      tourName: 'Sample Tour',
      travelDates: 'Sample dates',
      firstName: 'Sample',
    });
    await expect(previewReviewLink('preview-used')).resolves.toEqual({ status: 'invalid', reason: 'used' });
    await expect(previewReviewLink('preview-expired')).resolves.toEqual({ status: 'invalid', reason: 'expired' });
    await expect(previewReviewLink('preview-anything')).resolves.toEqual({ status: 'invalid', reason: 'not_found' });
    await expect(previewReviewLink('abcdefghijklmnopqrstuvwxyz0123456789')).resolves.toBeNull();
  });

  it('is off without USE_FIXTURES=1, and off in production even with it', async () => {
    delete env.USE_FIXTURES;
    await expect(previewReviewLink('preview-valid')).resolves.toBeNull();
    env.USE_FIXTURES = '1';
    env.NODE_ENV = 'production';
    await expect(previewReviewLink('preview-valid')).resolves.toBeNull();
  });

  it('a preview submit waits a second, then succeeds, and never calls the CRM', async () => {
    jest.useFakeTimers();
    let settled = false;
    const pending = POST(request('preview-valid')).then((response) => {
      settled = true;
      return response;
    });

    await jest.advanceTimersByTimeAsync(900);
    expect(settled).toBe(false);
    await jest.advanceTimersByTimeAsync(200);

    const response = await pending;
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ data: { received: true } });
    expect(server.receivedReviews).toHaveLength(0);
  });

  it('a preview "used" link answers 410 used, without the CRM', async () => {
    const response = await POST(request('preview-used'));
    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ reason: 'used' });
    expect(server.receivedReviews).toHaveLength(0);
  });

  it('without USE_FIXTURES a preview link is just a bad link: 410, and nothing is sent', async () => {
    delete env.USE_FIXTURES;
    const response = await POST(request('preview-valid'));
    expect(response.status).toBe(410);
    expect(server.receivedReviews).toHaveLength(0);
  });
});
