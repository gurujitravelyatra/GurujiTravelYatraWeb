import type { Metadata } from 'next';

import { getPlaces, getTours, type TourListParams } from '@/server/crm/client';
import type { CrmCategory, CrmTourCard } from '@/server/crm/types';
import { customizeToursUrl } from '@/server/trip-finder/resolve';

import { SiteShell } from '@/components/layout/SiteShell';
import { TourPackagesHero } from '@/components/tour-packages/TourPackagesHero';
import { PackagesSections } from '@/components/tour-packages/PackagesSections';
import { TripFinder } from '@/components/home/TripFinder';
import { destinationSuggestionsFrom, monthNameFromKey, tabForCategory } from '@/lib/trip-finder-prefill';

/**
 * CANONICAL — every filtered view of this route points back at the plain
 * `/tour-packages`. Deliberately a STATIC object rather than
 * `generateMetadata({ searchParams })`: a static export cannot read the
 * query string at all, so it is structurally impossible for a filtered
 * variant to emit a canonical pointing at itself.
 */
export const metadata: Metadata = {
  title: 'Tour Packages',
  description: 'Discover handpicked journeys across India and abroad — filter by category, destination and travel month.',
  alternates: {
    canonical: '/tour-packages',
  },
};

interface TourPackagesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(param: string | string[] | undefined): string | undefined {
  return Array.isArray(param) ? param[0] : param;
}

const CRM_CATEGORIES: CrmCategory[] = ['Spiritual', 'Adventure', 'International', 'Family', 'Group'];

function resolveCategory(value: string | undefined): CrmCategory | undefined {
  return CRM_CATEGORIES.find((category) => category === value);
}

type TourScope = 'Domestic' | 'International' | 'All';

/**
 * Brief §C2 (2026-11-14), after the audit: the CRM contract has no
 * domestic/international flag anywhere (not on `CrmPlace`, not a separate
 * site setting) — the ONLY real signal is the `category: 'International'`
 * value itself. So "Domestic" is defined as "not categorised
 * International", never guessed from a place's `region` (that field holds
 * Indian state names even for places with no international tours at all).
 * `scope` is still honoured for links that carry it (the home page's
 * "View All International Tours" uses `scope=international`).
 */
function resolveScope(value: string | undefined): TourScope {
  return value === 'domestic' ? 'Domestic' : value === 'international' ? 'International' : 'All';
}

/** `YYYY-MM` only — anything else is dropped rather than sent to the CRM. */
function resolveMonth(value: string | undefined): string | undefined {
  return value && /^\d{4}-\d{2}$/.test(value) ? value : undefined;
}

/** Per request; the Trip Finder's own resolver already asks for pages this size. */
const FETCH_PAGE_SIZE = 100;
/** Safety stop: never more than this many CRM calls for one page view. */
const MAX_FETCH_PAGES = 10;

/**
 * Round 5, Part 5c: the rows show EVERY matching tour, so this reads all
 * pages of `GET /public/tours` (normally one request), using the page size
 * the CRM reports back in case it caps the requested one.
 */
async function getAllTours(params: Omit<TourListParams, 'page' | 'pageSize'>): Promise<CrmTourCard[]> {
  const first = await getTours({ ...params, page: 1, pageSize: FETCH_PAGE_SIZE });
  const perPage = first.pageSize > 0 ? first.pageSize : FETCH_PAGE_SIZE;
  const pages = Math.min(MAX_FETCH_PAGES, Math.ceil(first.total / perPage));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, index) => getTours({ ...params, page: index + 2, pageSize: FETCH_PAGE_SIZE }))
  );
  const seen = new Set<string>();
  return [first, ...rest]
    .flatMap((response) => response.tours)
    .filter((tour) => (seen.has(tour.slug) ? false : (seen.add(tour.slug), true)));
}

/**
 * `/tour-packages` — Server Component.
 *
 * Round 5 (2026-11-21), Part 5: two home-style rows (Explore India /
 * Explore International, see `PackagesSections`) under the shared Trip
 * Finder, which is the page's only search. The URL filters it produces —
 * `category`, `place` (a CRM place slug) and `month` (`YYYY-MM`), plus the
 * older `scope` — are real `GET /public/tours` query parameters, applied
 * server-side as before. An unrecognised value is dropped rather than sent
 * to the CRM. (`travellers` is not a tour property the CRM can filter on;
 * the Trip Finder only carries it to /customize-tours.)
 *
 * Reading `searchParams` makes this route render per-request.
 */
export default async function TourPackagesPage({ searchParams }: TourPackagesPageProps) {
  const query = await searchParams;

  const scope = resolveScope(firstValue(query.scope));
  const category = scope === 'International' ? 'International' : resolveCategory(firstValue(query.category));
  const place = firstValue(query.place) || undefined;
  const month = resolveMonth(firstValue(query.month));
  const travellers = firstValue(query.travellers);

  const [tours, places] = await Promise.all([getAllTours({ category, place, month }), getPlaces()]);

  // Which rows the filters allow at all: an International category/scope
  // rules out the India row; any other category, or scope=domestic, rules
  // out the International one.
  const indiaAllowed = category !== 'International' && scope !== 'International';
  const internationalAllowed = scope !== 'Domestic' && (category === undefined || category === 'International');
  const indiaTours = indiaAllowed ? tours.filter((tour) => tour.category !== 'International') : null;
  const internationalTours = internationalAllowed ? tours.filter((tour) => tour.category === 'International') : null;

  const placeName = place ? (places.find((entry) => entry.slug === place)?.name ?? place) : undefined;
  const monthName = monthNameFromKey(month);
  const activeFilters = [
    scope === 'Domestic' ? 'India' : undefined,
    category,
    placeName,
    monthName && month ? `${monthName} ${month.slice(0, 4)}` : undefined,
  ].filter((value): value is string => Boolean(value));

  return (
    <SiteShell activePath="/tour-packages" pageLabel="Tour Packages">
      <TourPackagesHero />
      <PackagesSections
        indiaTours={indiaTours}
        internationalTours={internationalTours}
        activeFilters={activeFilters}
        customizeHref={customizeToursUrl(placeName ?? '', monthName ?? '', travellers ?? '')}
        finder={
          // Round 4, Part 8: the shared Trip Finder. Pre-selects the tab of the
          // current category filter and prefills the destination (the place
          // filter's name) and month from the URL.
          <TripFinder
            destinationSuggestions={destinationSuggestionsFrom(places)}
            initialTab={tabForCategory(category)}
            initialDestination={placeName}
            initialMonth={monthName}
            initialTravellers={travellers}
            className="w-full"
            data-testid="listing-trip-finder"
          />
        }
      />
    </SiteShell>
  );
}
