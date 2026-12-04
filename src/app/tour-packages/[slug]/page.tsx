import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { getTourBySlug } from '@/server/crm/client';
import { SiteShell } from '@/components/layout/SiteShell';
import { PhotoPlaceholder } from '@/components/ui/photo-placeholder';
import { PriceOnRequest } from '@/components/ui/price-on-request';
import { fareTiers, tourPhotos, tourRoute } from '@/lib/tour-detail';
import { TourGallery } from '@/components/tour-detail/TourGallery';
import { formatCrmPrice } from '@/lib/rupees';
import { TourHeader } from '@/components/tour-detail/TourHeader';
import { RouteStrip } from '@/components/tour-detail/RouteStrip';
import { TourSectionNav, type TourSection } from '@/components/tour-detail/TourSectionNav';

/** Scroll margin for a section the mini navbar links to: clears the floating navbar and the mini navbar. */
const SECTION_SCROLL = 'scroll-mt-[150px] sm:scroll-mt-[156px]';

interface PackageDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(param: string | string[] | undefined): string | undefined {
  return Array.isArray(param) ? param[0] : param;
}

/**
 * CRM-migration Step 2: no more `generateStaticParams()`. The old build-time
 * SSG model enumerated every tour from the database at build time; the CRM
 * is now the single source of truth and can add/remove/retire a tour
 * without a redeploy, so every slug is resolved on demand through
 * `getTourBySlug()` (cached/tagged for 60s via Next's fetch cache, same as
 * every other CRM read) and `dynamicParams` stays at its default `true`.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getTourBySlug(slug);
  if (result.status !== 'found') return {};
  // Round 7, Part B: the tab title is the tour's name. Several live CRM
  // seoTitle values are slugs ("kashmir-tour", "vaishnodevi"), which made tab
  // titles like "kashmir-tour · Guruji Travel Yatra", so seoTitle is not used.
  return {
    title: result.tour.name,
    description: result.tour.seoDescription || result.tour.shortDescription,
  };
}

/**
 * `/tour-packages/[slug]` — Server Component.
 *
 * Three outcomes, matching the contract exactly:
 *  - `found` → render the full detail;
 *  - `redirect` → the slug is retired but the tour still exists; issue the
 *    website's OWN redirect (the contract is explicit that the CRM's `200`
 *    body is not itself a redirect);
 *  - `not-found` → `notFound()`, identical to a tour that never existed —
 *    the CRM's own design rule is that withheld/retired/absent are never
 *    distinguishable to a caller.
 */
export default async function PackageDetailPage({ params, searchParams }: PackageDetailPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  // Brief §B (2026-11-14), Trip Finder business rule 2: the Group tab can
  // land here with a "no departure in the chosen month" note — never a
  // reason it was redirected away, just context for what's shown below.
  const note = firstValue(query.note);
  const result = await getTourBySlug(slug);

  if (result.status === 'not-found') notFound();
  if (result.status === 'redirect') redirect(`/tour-packages/${result.redirectTo}`);

  const tour = result.tour;
  const photos = tourPhotos(tour);
  const route = tourRoute(tour);
  const tiers = fareTiers(tour.pricingOptions);
  const hasOverview = Boolean(tour.description.trim()) || tour.highlights.length > 0;
  const hasInclusions = tour.inclusions.length > 0 || tour.exclusions.length > 0;
  // Round 7, Part C: the mini navbar links only to sections this tour has, in page order. "Contact" is the
  // site-wide WhatsApp box (`WhatsAppCtaSection`, id="contact") that SiteShell renders after every page.
  const sections: TourSection[] = [
    ...(hasOverview ? [{ id: 'overview', label: 'Overview' }] : []),
    ...(tour.itinerary.length > 0 ? [{ id: 'itinerary', label: 'Itinerary' }] : []),
    ...(hasInclusions ? [{ id: 'inclusions', label: 'Inclusions & Exclusions' }] : []),
    ...(tiers.length > 0 ? [{ id: 'fares', label: 'Fares' }] : []),
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <SiteShell activePath="/tour-packages" pageLabel={tour.name}>
      {/*
        Round 7: the page sits on our home page's secondary background
        (redux-cream) with white cards on it. The negative margin pulls the
        cream up behind the floating navbar, over the padding SiteShell's
        <main> adds for it, so there is no white band at the top.
      */}
      <div className="-mt-[104px] bg-redux-cream pt-[104px] font-redux-sans sm:-mt-[112px] sm:pt-[112px]" data-testid="tour-page">
        <div className="mx-auto max-w-[1320px] px-4 pb-10 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 py-4 text-sm text-redux-ink-mute">
            <Link href="/" className="rounded text-redux-ink-mute transition-colors hover:text-redux-crimson">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/tour-packages" className="rounded text-redux-ink-mute transition-colors hover:text-redux-crimson">
              Tour Packages
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-redux-ink-soft">
              {tour.name}
            </span>
          </nav>

          {note && tour.category === 'Group' && (
            <p role="status" className="mb-4 rounded-2xl border border-red-100 bg-redux-crimson-tint px-5 py-3 text-sm font-semibold text-redux-crimson">
              {note}
            </p>
          )}

          {/* Round 7, Part A: cover + gallery in one photo area; the old separate "Photos" section is gone. */}
          {photos.length > 0 ? (
            <TourGallery photos={photos} tourName={tour.name} tagline={tour.shortDescription} />
          ) : (
            <PhotoPlaceholder photoKey={tour.name} alt={tour.name} className="h-[280px] w-full rounded-3xl 760:h-[380px]" />
          )}

          {/* Round 7, Part B: the header sits BELOW the photos (the reference has it above). */}
          <div className="mt-8 sm:mt-10">
            <TourHeader tour={tour} />
          </div>

          {/* Round 7, Part C: route row (only when the CRM has two or more stops). */}
          <div className="mt-8">
            <RouteStrip stops={route} />
          </div>
        </div>

        <TourSectionNav sections={sections} />

        <div className="mx-auto flex max-w-[1320px] flex-col gap-14 px-4 py-12 sm:gap-16 sm:px-6 sm:py-16 lg:px-8">
          {hasOverview && (
            <section id="overview" aria-label="Overview" className={SECTION_SCROLL}>
              {tour.description && <p className="text-15 leading-[1.5] text-gty-body">{tour.description}</p>}
              {tour.highlights.length > 0 && (
                <ul className="mt-4 flex flex-col gap-[6px] text-14 text-gty-body">
                  {tour.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {tour.itinerary.length > 0 && (
            <section id="itinerary" aria-label="Itinerary" className={SECTION_SCROLL}>
              <ol className="flex flex-col gap-3">
                {tour.itinerary.map((day) => (
                  <li key={day.day} className="rounded-14 border border-gty-border bg-white px-4 py-3">
                    <p className="text-13 font-bold text-gty-ink">
                      Day {day.day}: {day.title}
                    </p>
                    <p className="text-13-5 text-gty-body">{day.detail}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* User decision (2026-11-14, Trip Finder business rules, item 1): only Group tours have fixed departures/seats to show here. */}
          {tour.category === 'Group' && tour.departures.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-16 font-extrabold text-gty-ink">Upcoming departures</h2>
              <ul className="flex flex-wrap gap-3">
                {tour.departures.map((departure) => (
                  <li key={departure.date} className="flex min-w-[160px] flex-col gap-1 rounded-14 border border-gty-border bg-white px-4 py-3">
                    <span className="text-13 font-bold text-gty-ink">{departure.date}</span>
                    <span className="text-12-5 text-gty-body">{departure.soldOut ? 'Sold out' : `${departure.seatsLeft} seats left`}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tour.cancellationPolicy && (
            <section className="flex flex-col gap-2">
              <h2 className="text-16 font-extrabold text-gty-ink">Cancellation Policy</h2>
              <p className="text-13-5 leading-[1.6] text-gty-body">{tour.cancellationPolicy}</p>
            </section>
          )}

          {hasInclusions && (
            <section id="inclusions" aria-label="Inclusions and exclusions" className={`grid gap-6 760:grid-cols-2 ${SECTION_SCROLL}`}>
              {tour.inclusions.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h2 className="text-16 font-extrabold text-gty-ink">Inclusions</h2>
                  <ul className="flex flex-col gap-[6px] text-13-5 text-gty-body">
                    {tour.inclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {tour.exclusions.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h2 className="text-16 font-extrabold text-gty-ink">Exclusions</h2>
                  <ul className="flex flex-col gap-[6px] text-13-5 text-gty-body">
                    {tour.exclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {tiers.length > 0 && (
            <section id="fares" aria-label="Fares" className={`flex flex-col gap-3 ${SECTION_SCROLL}`}>
              <h2 className="text-16 font-extrabold text-gty-ink">Pricing</h2>
              <ul className="flex flex-wrap gap-3">
                {tour.pricingOptions.map((option) => (
                  <li key={option.label} className="flex min-w-[180px] flex-col gap-1 rounded-14 border border-gty-border bg-white px-4 py-3">
                    <span className="text-13 font-bold text-gty-ink">{option.label}</span>
                    <span className="text-20 font-extrabold text-gty-primary">{formatCrmPrice(option.price) ?? <PriceOnRequest interactive={false} />}</span>
                    {option.note && <span className="text-11-5 text-gty-subtle">{option.note}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
