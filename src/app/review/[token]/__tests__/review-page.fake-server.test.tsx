/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from 'react-dom/server.node';

import { FakeCrmServer, defaultFakeCrmState } from '@/server/crm/test-support/fake-crm-server';

import ReviewPage, { metadata } from '../page';

jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

/** Round 6, Part 1 — /review/[token] checks the token on the server, against the LOCAL fake CRM only. */

const server = new FakeCrmServer();
const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
const original = { url: process.env.CRM_API_URL, key: process.env.WEBSITE_API_KEY };

beforeAll(() => server.start());
afterAll(() => server.stop());
beforeEach(() => {
  server.resetState();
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

async function render(token = TOKEN): Promise<string> {
  return renderToStaticMarkup(await ReviewPage({ params: Promise.resolve({ token }) }));
}

describe('/review/[token]', () => {
  it('is never indexed or followed, and sends no Referer', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false, googleBot: { index: false, follow: false } });
    expect(metadata.referrer).toBe('no-referrer');
  });

  it('a valid link shows the form, asking about the trip by name, with the first name prefilled; the key is sent server-side', async () => {
    server.setState({ reviewRequests: { [TOKEN]: { valid: true, tourName: 'Test Tour', travelDates: '1–5 Nov 2026', firstName: 'Test' } } });
    const html = await render();
    expect(html).toContain('How was your Test Tour trip, Test?');
    expect(html).toContain('1–5 Nov 2026');
    expect(html).toMatch(/id="review-display-name"[^>]*value="Test"/);
    expect(html).toContain('Send my review');
    expect(html).not.toContain(defaultFakeCrmState().websiteApiKey);
    expect(server.reviewRequestApiKeys).toEqual([defaultFakeCrmState().websiteApiKey]);
  });

  it.each([
    ['used', 'This review has already been sent'],
    ['expired', 'This review link has expired'],
    ['revoked', 'This review link is not valid'],
    ['not_found', 'This review link is not valid'],
  ] as const)('a %s link shows its own message and a WhatsApp button, not the form', async (reason, heading) => {
    server.setState({ reviewRequests: { [TOKEN]: { reason } } });
    const html = await render();
    expect(html).toContain(`data-reason="${reason}"`);
    expect(html).toContain(heading);
    expect(html).toContain('Message us on WhatsApp');
    expect(html).toContain('https://wa.me/');
    expect(html).not.toContain('Send my review');
  });

  it('an unknown token is "not valid"; a malformed one is not even sent to the CRM', async () => {
    expect(await render()).toContain('data-reason="not_found"');
    server.reviewRequestApiKeys.length = 0;
    expect(await render('not a token!')).toContain('data-reason="not_found"');
    expect(server.reviewRequestApiKeys).toHaveLength(0);
  });

  it('when the CRM cannot be asked (no API key), says so instead of blaming the link', async () => {
    delete process.env.WEBSITE_API_KEY;
    const html = await render();
    expect(html).toContain('data-reason="unavailable"');
    expect(html).toContain('We could not open your review form');
  });
});
