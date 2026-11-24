import type { Metadata } from 'next';

import { getSite } from '@/server/crm/client';
import { checkReviewRequest, type ReviewRequestCheck } from '@/server/reviews/crm-reviews';
import { previewReviewLink } from '@/server/reviews/review-preview';
import { isPlausibleReviewToken } from '@/lib/review-form-rules';
import { resolveSiteContact } from '@/lib/site-contact';

import { SiteShell } from '@/components/layout/SiteShell';
import { ReviewForm } from '@/components/reviews/ReviewForm';
import { ReviewLinkProblem } from '@/components/reviews/ReviewLinkProblem';

/**
 * A personal link, sent to one customer: never indexed or followed, never
 * in the sitemap, and the token is not sent on as a Referer to other sites.
 */
export const metadata: Metadata = {
  title: 'Share your review',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
};

/** Every visit asks the CRM again: a link stops working the moment it has been used. */
export const dynamic = 'force-dynamic';

interface ReviewPageProps {
  params: Promise<{ token: string }>;
}

/**
 * Round 6 (2026-11-21), Part 1 — `/review/[token]`, the page a customer's
 * review link opens. The token is checked on the server through the CRM
 * (`GET /public/review-requests/:token`, with WEBSITE_API_KEY, which never
 * reaches the browser). A usable link shows the review form; otherwise a
 * message for the reason (used, expired, not valid) with a WhatsApp button.
 */
export default async function ReviewPage({ params }: ReviewPageProps) {
  const { token } = await params;
  // A local preview link (USE_FIXTURES=1, never in production) never reaches the CRM.
  const preview = await previewReviewLink(token);
  const [check, site] = await Promise.all([
    preview
      ? Promise.resolve(preview)
      : isPlausibleReviewToken(token)
        ? checkReviewRequest(token)
        : Promise.resolve<ReviewRequestCheck>({ status: 'invalid', reason: 'not_found' }),
    getSite(),
  ]);
  const contact = resolveSiteContact(site.settings);

  return (
    <SiteShell activePath="/review" pageLabel="Review">
      <section className="bg-white px-4 pb-16 pt-6 font-redux-sans sm:px-6 sm:pb-24 sm:pt-10">
        <div className="mx-auto w-full max-w-[640px]">
          {check.status === 'valid' ? (
            <ReviewForm
              token={token}
              tourName={check.tourName}
              firstName={check.firstName}
              travelDates={check.travelDates}
              whatsappUrl={contact.whatsappUrl}
            />
          ) : (
            <ReviewLinkProblem reason={check.reason} whatsappUrl={contact.whatsappUrl} />
          )}
        </div>
      </section>
    </SiteShell>
  );
}
