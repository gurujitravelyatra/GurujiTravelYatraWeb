import { getTourBySlug } from '@/server/crm/client';
import { isSafeMediaUrl } from '@/lib/cloudinary-url';

/**
 * Round 10, section 9: `GET /api/brochure/<slug>` — the tour's brochure PDF
 * from our own origin, as a download.
 *
 * Why: the old success screen's "Download brochure" button was an inert stub,
 * and a direct link to `media.gurujitravelyatra.com` could not force a
 * download anyway (browsers ignore `download` on a cross-origin URL). This
 * route streams the file with `Content-Disposition: attachment`.
 *
 * Not an open proxy: the only input is a slug; the file URL comes from the
 * CRM's own published tour (`GET /public/tours/:slug`, which never returns an
 * unpublished one), and only from our media host. Anything else is a 404.
 */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG = 200;

function notFound(): Response {
  return new Response('Brochure not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params;
  if (!slug || slug.length > MAX_SLUG || !SLUG.test(slug)) return notFound();

  let brochureUrl: string | null = null;
  try {
    const result = await getTourBySlug(slug);
    if (result.status === 'found') brochureUrl = result.tour.brochureUrl;
  } catch (error) {
    console.error(`[brochure] ${slug}: tour lookup failed: ${error instanceof Error ? error.message : String(error)}`);
    return new Response('Brochure unavailable, please try again', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!brochureUrl || !isSafeMediaUrl(brochureUrl)) return notFound();

  let upstream: Response;
  try {
    upstream = await fetch(brochureUrl, { cache: 'no-store' });
  } catch (error) {
    console.error(`[brochure] ${slug}: file fetch failed: ${error instanceof Error ? error.message : String(error)}`);
    return new Response('Brochure unavailable, please try again', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!upstream.ok || !upstream.body) return notFound();

  const headers = new Headers({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${slug}-brochure.pdf"`,
    'Cache-Control': 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  const length = upstream.headers.get('content-length');
  if (length && /^\d+$/.test(length)) headers.set('Content-Length', length);
  return new Response(upstream.body, { status: 200, headers });
}
