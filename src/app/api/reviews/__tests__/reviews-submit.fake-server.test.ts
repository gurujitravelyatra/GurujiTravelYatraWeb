/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { FakeCrmServer, defaultFakeCrmState } from '@/server/crm/test-support/fake-crm-server';
import { REVIEW_MESSAGES, REVIEW_PHOTO_MAX_BYTES } from '@/lib/review-form-rules';

import { POST } from '../route';

/**
 * Round 6, Part 1 — `POST /api/reviews` end to end: a real multipart request
 * through the real route and the real `submitReview()`, to the LOCAL fake
 * CRM (127.0.0.1, ephemeral port). Nothing here can reach the real CRM.
 */

const server = new FakeCrmServer();
const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
const original = { url: process.env.CRM_API_URL, key: process.env.WEBSITE_API_KEY };

beforeAll(() => server.start());
afterAll(() => server.stop());
beforeEach(() => {
  server.resetState();
  server.setState({ reviewRequests: { [TOKEN]: { valid: true, tourName: 'Test Tour', travelDates: '1–5 Nov 2026', firstName: 'Test' } } });
  process.env.CRM_API_URL = server.url;
  process.env.WEBSITE_API_KEY = defaultFakeCrmState().websiteApiKey;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  process.env.CRM_API_URL = original.url;
  if (original.key === undefined) delete process.env.WEBSITE_API_KEY;
  else process.env.WEBSITE_API_KEY = original.key;
  jest.restoreAllMocks();
});

const VALID_TEXT = 'A test review that is comfortably longer than thirty characters.';

function photo(name: string, type: string, bytes = 1024): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

function request(overrides: Record<string, string | null> = {}, photos: File[] = []): NextRequest {
  const form = new FormData();
  const fields: Record<string, string | null> = {
    token: TOKEN,
    displayName: 'Test',
    rating: '5',
    text: VALID_TEXT,
    consentToPublish: 'true',
    turnstileToken: 'test-turnstile-token',
    ...overrides,
  };
  for (const [name, value] of Object.entries(fields)) if (value !== null) form.set(name, value);
  for (const file of photos) form.append('photos', file);
  return new NextRequest('https://gurujitravelyatra.com/api/reviews', { method: 'POST', body: form });
}

describe('POST /api/reviews', () => {
  it('sends a valid review to the CRM with the contract field names, the API key and the photos, and answers 201', async () => {
    const response = await POST(request({ displayName: '  Test  ' }, [photo('a.jpg', 'image/jpeg'), photo('b.heic', 'image/heic')]));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ data: { received: true } });

    expect(server.receivedReviews).toHaveLength(1);
    const [received] = server.receivedReviews;
    expect(received.apiKey).toBe(defaultFakeCrmState().websiteApiKey);
    expect(received.fields).toEqual({
      token: TOKEN,
      displayName: 'Test',
      rating: '5',
      text: VALID_TEXT,
      consentToPublish: 'true',
      turnstileToken: 'test-turnstile-token',
    });
    expect(received.photos.map((item) => item.name)).toEqual(['a.jpg', 'b.heic']);
  });

  it.each([
    ['rating', { rating: null }, REVIEW_MESSAGES.rating],
    ['rating', { rating: '6' }, REVIEW_MESSAGES.rating],
    ['displayName', { displayName: '' }, REVIEW_MESSAGES.displayNameRequired],
    ['displayName', { displayName: 'A' }, REVIEW_MESSAGES.displayNameLength],
    ['text', { text: 'Too short.' }, REVIEW_MESSAGES.textShort],
    ['text', { text: 'x'.repeat(1501) }, REVIEW_MESSAGES.textLong],
    ['consentToPublish', { consentToPublish: null }, REVIEW_MESSAGES.consent],
    ['turnstileToken', { turnstileToken: '' }, REVIEW_MESSAGES.turnstile],
  ])('rejects a bad %s with its own message and never calls the CRM', async (field, overrides, message) => {
    const response = await POST(request(overrides));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.fields[field]).toEqual([message]);
    expect(server.receivedReviews).toHaveLength(0);
  });

  it('refuses more than 4 photos, a non-photo file, and a photo over 10 MB', async () => {
    const five = Array.from({ length: 5 }, (_, i) => photo(`p${i}.jpg`, 'image/jpeg'));
    let body = await (await POST(request({}, five))).json();
    expect(body.fields.photos).toEqual([REVIEW_MESSAGES.photoCount]);

    body = await (await POST(request({}, [photo('notes.pdf', 'application/pdf')]))).json();
    expect(body.fields.photos[0]).toContain('"notes.pdf"');
    expect(body.fields.photos[0]).toContain(REVIEW_MESSAGES.photoType);

    body = await (await POST(request({}, [photo('big.jpg', 'image/jpeg', REVIEW_PHOTO_MAX_BYTES + 1)]))).json();
    expect(body.fields.photos[0]).toContain(REVIEW_MESSAGES.photoSize);
    expect(server.receivedReviews).toHaveLength(0);
  });

  it('a link that was already used, expired or withdrawn answers 410 with the reason', async () => {
    expect((await POST(request())).status).toBe(201);
    const again = await POST(request());
    expect(again.status).toBe(410);
    expect((await again.json()).reason).toBe('used');

    server.setState({ reviewRequests: { [TOKEN]: { reason: 'expired' } } });
    expect((await (await POST(request())).json()).reason).toBe('expired');

    const malformed = await POST(request({ token: 'short' }));
    expect(malformed.status).toBe(410);
    expect((await malformed.json()).reason).toBe('not_found');
  });

  it("passes the CRM's own per-field errors through to the form", async () => {
    server.setState({ reviewSubmitOverride: { status: 400, body: { fields: { text: ['Please write a little more.'], unknownField: ['x'] } } } });
    const body = await (await POST(request())).json();
    expect(body.fields).toEqual({ text: ['Please write a little more.'] });
  });

  it('rate limiting answers 429, and a CRM failure 502, each with a message for the visitor', async () => {
    server.setState({ reviewSubmitOverride: { status: 429, body: {} } });
    const limited = await POST(request());
    expect(limited.status).toBe(429);
    expect((await limited.json()).error).toMatch(/wait a minute/);

    server.setState({ reviewSubmitOverride: { status: 500, body: {} } });
    const failed = await POST(request());
    expect(failed.status).toBe(502);
    expect((await failed.json()).error).toMatch(/could not send your review/);
  });

  it('does not call out at all when WEBSITE_API_KEY is unset', async () => {
    delete process.env.WEBSITE_API_KEY;
    expect((await POST(request())).status).toBe(502);
    expect(server.receivedReviews).toHaveLength(0);
  });
});
