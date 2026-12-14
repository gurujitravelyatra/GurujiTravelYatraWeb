/**
 * @jest-environment node
 */
import { getTourBySlug } from '@/server/crm/client';

import { GET } from '../[slug]/route';

/** Round 10, section 9 — the same-origin brochure download. */

jest.mock('@/server/crm/client', () => ({ getTourBySlug: jest.fn() }));

const lookup = getTourBySlug as jest.Mock;
const call = (slug: string) => GET(new Request(`http://localhost/api/brochure/${slug}`), { params: Promise.resolve({ slug }) });
const BROCHURE = 'https://media.gurujitravelyatra.com/brochures/abc.pdf';

describe('GET /api/brochure/[slug]', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
    jest.clearAllMocks();
  });

  it("streams a published tour's brochure as an attachment named <slug>-brochure.pdf", async () => {
    lookup.mockResolvedValue({ status: 'found', tour: { brochureUrl: BROCHURE } });
    global.fetch = jest.fn().mockResolvedValue(new Response('%PDF-1.4', { status: 200, headers: { 'content-length': '8' } }));
    const response = await call('kashmir-tour');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toBe('attachment; filename="kashmir-tour-brochure.pdf"');
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(await response.text()).toBe('%PDF-1.4');
    expect(global.fetch).toHaveBeenCalledWith(BROCHURE, expect.anything());
  });

  it('is not an open proxy: bad slugs, unknown or redirected tours, tours without a brochure and foreign hosts are 404', async () => {
    global.fetch = jest.fn();
    expect((await call('../etc')).status).toBe(404);
    expect((await call('Bad Slug')).status).toBe(404);
    lookup.mockResolvedValueOnce({ status: 'not-found' });
    expect((await call('gone')).status).toBe(404);
    lookup.mockResolvedValueOnce({ status: 'redirect', redirectTo: 'other' });
    expect((await call('old')).status).toBe(404);
    lookup.mockResolvedValueOnce({ status: 'found', tour: { brochureUrl: null } });
    expect((await call('no-brochure')).status).toBe(404);
    lookup.mockResolvedValueOnce({ status: 'found', tour: { brochureUrl: 'https://evil.example/x.pdf' } });
    expect((await call('foreign')).status).toBe(404);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
