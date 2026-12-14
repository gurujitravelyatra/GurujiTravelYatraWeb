import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { getSite, getTourBySlug } from '@/server/crm/client';
import { resolveSiteContact } from '@/lib/site-contact';
import { withSampleRoute } from '@/server/tours/sample-tour-route';
import { SiteShell } from '@/components/layout/SiteShell';
import { PhotoPlaceholder } from '@/components/ui/photo-placeholder';
import { durationWithSlash, fareTiers, routeNightsLine, routeStops, tourPhotos } from '@/lib/tour-detail';
import { TourGallery } from '@/components/tour-detail/TourGallery';
import { formatCrmPrice } from '@/lib/rupees';
import { TourHeader } from '@/components/tour-detail/TourHeader';
import { RouteStrip } from '@/components/tour-detail/RouteStrip';
import { TourSectionNav, type TourSection } from '@/components/tour-detail/TourSectionNav';
import { ItineraryAccordion, TOUR_REVEAL } from '@/components/tour-detail/ItineraryAccordion';
import { TourPriceCard } from '@/components/tour-detail/TourPriceCard';
import { DeparturesSection, InclusionsSection, OverviewSection, PolicySection } from '@/components/tour-detail/TourContentSections';
import { Reveal } from '@/components/home/Reveal';
import { FaresSection } from '@/components/tour-detail/FaresSection';
import { AutoEnquiryPrompt } from '@/components/tour-detail/AutoEnquiryPrompt';
import { todayInIndia, tourDepartureRows } from '@/lib/departures';

/** Scroll margin for a section the mini navbar links to: clears the floating navbar and the mini navbar. */
const SECTION_SCROLL = 'scroll-mt-[150px] sm:scroll-mt-[156px]';

/**
 * Round 8: the price card's sticky top (lg and up) clears the floating navbar
 * (top 16px + 64px) and the sticky mini navbar (top 88px, about 51px tall).
 */
const PRICE_CARD_TOP = 'lg:top-[160px]';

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

  // Round 8: USE_FIXTURES=1 (dev only) adds a sample route to one tour until the CRM sends `route`.
  const tour = withSampleRoute(result.tour);
  const contact = resolveSiteContact((await getSite()).settings);
  const photos = tourPhotos(tour);
  const route = routeStops(tour.route);
  const tiers = fareTiers(tour.pricingOptions);
  // Round 10: this tour's upcoming dates (any category), past dates dropped.
  const departureRows = tourDepartureRows(tour.departures, tour.price, todayInIndia());
  const hasOverview = Boolean(tour.description.trim()) || tour.highlights.length > 0;
  const hasInclusions = tour.inclusions.length > 0 || tour.exclusions.length > 0;
  // Round 7, Part C: the mini navbar links only to sections this tour has, in page order. "Contact" is the
  // site-wide WhatsApp box (`WhatsAppCtaSection`, id="contact") that SiteShell renders after every page.
  const sections: TourSection[] = [
    ...(hasOverview ? [{ id: 'overview', label: 'Overview' }] : []),
    ...(tour.itinerary.length > 0 ? [{ id: 'itinerary', label: 'Itinerary' }] : []),
    ...(hasInclusions ? [{ id: 'inclusions', label: 'Inclusions & Exclusions' }] : []),
    ...(departureRows.length > 0 ? [{ id: 'departures', label: 'Departures' }] : []),
    ...(tiers.length > 0 ? [{ id: 'fares', label: 'Fares' }] : []),
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <SiteShell activePath="/tour-packages" pageLabel={tour.name}>
      {/* Round 9, Part 2: the enquiry popup opens by itself after a few seconds, once per session. */}
      <AutoEnquiryPrompt tourName={tour.name} tourSlug={tour.slug} />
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

          {/* Round 8: route row from the CRM `route` field only (hidden with fewer than two stops). */}
          {route.length > 0 && (
            <Reveal {...TOUR_REVEAL}>
              <RouteStrip stops={route} days={tour.itinerary} />
            </Reveal>
          )}
        </div>

        <TourSectionNav sections={sections} />

        <div className="mx-auto flex max-w-[1320px] flex-col gap-14 px-4 py-12 sm:gap-16 sm:px-6 sm:py-16 lg:px-8">
          {hasOverview && (
            <section id="overview" aria-labelledby="overview-heading" className={SECTION_SCROLL}>
              <Reveal>
                <OverviewSection tour={tour} headingId="overview-heading" />
              </Reveal>
            </section>
          )}

          {tour.itinerary.length > 0 && (
            <section id="itinerary" aria-labelledby="itinerary-heading" className={SECTION_SCROLL}>
              {/*
                Round 8: two columns on lg and up, the days on the left and the price card on the
                right. The card is sticky inside this grid only, so it stops at the end of the last
                day card and never reaches the sections below. Below lg there is no card (the fares
                section and the phone action bar cover it).
              */}
              <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
                <div className="min-w-0">
                  <ItineraryAccordion days={tour.itinerary} headingId="itinerary-heading" />
                </div>
                <aside aria-label="Trip summary" className={`hidden min-w-0 lg:sticky lg:block ${PRICE_CARD_TOP}`} data-testid="tour-price-aside">
                  <Reveal {...TOUR_REVEAL}>
                    <TourPriceCard
                      tourName={tour.name}
                      slug={tour.slug}
                      category={tour.category}
                      priceLabel={formatCrmPrice(tour.price) ?? null}
                      duration={durationWithSlash(tour.durationDays, tour.durationNights)}
                      nightsLine={routeNightsLine(tour.route)}
                      whatsappHref={`${contact.whatsappUrl}?text=${encodeURIComponent(`Hello, I want details about the ${tour.name} tour.`)}`}
                      phoneTel={contact.phoneTel}
                      phoneDisplay={contact.phoneDisplay}
                    />
                  </Reveal>
                </aside>
              </div>
            </section>
          )}


          {tour.cancellationPolicy.trim() && (
            <section aria-labelledby="policy-heading">
              <Reveal>
                <PolicySection policy={tour.cancellationPolicy} headingId="policy-heading" />
              </Reveal>
            </section>
          )}

          {hasInclusions && (
            <section id="inclusions" aria-labelledby="inclusions-heading" className={SECTION_SCROLL}>
              <Reveal>
                <InclusionsSection inclusions={tour.inclusions} exclusions={tour.exclusions} priceLabel={formatCrmPrice(tour.price) ?? null} headingId="inclusions-heading" />
              </Reveal>
            </section>
          )}

          {/* Round 10: the tour's upcoming dates sit right above the fares (every category; the departures cards link here). */}
          {departureRows.length > 0 && (
            <section id="departures" aria-labelledby="departures-heading" className={SECTION_SCROLL}>
              <Reveal>
                <DeparturesSection rows={departureRows} tourName={tour.name} tourSlug={tour.slug} headingId="departures-heading" />
              </Reveal>
            </section>
          )}

          {/* Round 7, Part E: fares and the quick estimate come LAST (the reference has them right after the header). */}
          {tiers.length > 0 && (
            <section id="fares" aria-labelledby="fares-heading" className={SECTION_SCROLL}>
              <Reveal>
                <FaresSection tiers={tiers} currency={tour.pricingOptions[0]?.price.currency ?? 'INR'} headingId="fares-heading" />
              </Reveal>
            </section>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
