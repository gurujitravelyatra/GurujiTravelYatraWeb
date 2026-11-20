import Link from 'next/link';
import type { ReactNode } from 'react';

import type { CrmTourCard } from '@/server/crm/types';
import { TourRailSection } from '@/components/home/TourRailSection';

export interface PackagesSectionsProps {
  /** Domestic tours (every category except International) matching the URL filters; `null` when the filters exclude the section. */
  indiaTours: CrmTourCard[] | null;
  /** International-category tours matching the URL filters; `null` when the filters exclude the section. */
  internationalTours: CrmTourCard[] | null;
  /** The shared Trip Finder, over the hero's bottom edge. */
  finder: ReactNode;
  /** Human-readable active filters ("Adventure", "Manali", "March 2027"); empty when none. */
  activeFilters: string[];
  /** Where the "plan it with us" button goes when nothing matches — /customize-tours with the filters prefilled. */
  customizeHref: string;
}

/**
 * Round 5 (2026-11-21), Part 5 — /tour-packages is the home page's two tour
 * rows, "Explore India" and "Explore International", rendered through the
 * SAME `TourRailSection` (swipe + snap on mobile, 4 / 3 / 2 per view with
 * arrows, drag and keyboard on desktop, the same card and entrance). Every
 * matching tour is in its row — no 12-card cap and no "View all" link (this
 * page IS the full list).
 *
 * The Trip Finder at the top is the only search on the page: the old filter
 * panel (destination type, travel month, category chips, count, pagination)
 * is gone. Filters arrive in the URL; when any are active a single line says
 * what they are, with a link that clears them.
 *
 * A section with no matching tours is not rendered. When neither has any,
 * a short message points to /customize-tours with the filters carried over.
 */
export function PackagesSections({ indiaTours, internationalTours, finder, activeFilters, customizeHref }: PackagesSectionsProps) {
  const showIndia = Boolean(indiaTours && indiaTours.length > 0);
  const showInternational = Boolean(internationalTours && internationalTours.length > 0);

  return (
    <div data-testid="packages-results">
      <div className="relative z-[4] -mt-[70px] px-gx">{finder}</div>

      {activeFilters.length > 0 && (
        <p data-testid="packages-active-filters" className="mx-auto mt-6 max-w-[1320px] px-4 text-sm text-redux-ink-mute sm:px-6 lg:px-8">
          Showing tours for <span className="font-semibold text-stone-800">{activeFilters.join(' · ')}</span>
          <span aria-hidden="true"> · </span>
          <Link
            href="/tour-packages"
            className="rounded font-bold text-redux-crimson underline decoration-redux-crimson/30 underline-offset-4 outline-none hover:decoration-redux-crimson focus-visible:ring-2 focus-visible:ring-redux-crimson"
          >
            Clear
          </Link>
        </p>
      )}

      {showIndia && (
        <TourRailSection
          eyebrow="Handpicked for you"
          title={
            <>
              Explore <em className="italic text-redux-crimson">India</em>
            </>
          }
          railLabel="Explore India tours"
          tours={indiaTours!}
          sectionTestId="packages-india"
          railTestId="packages-india-rail"
          className="bg-white px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        />
      )}

      {showInternational && (
        <TourRailSection
          title={
            <>
              Explore <em className="italic text-redux-crimson">International</em>
            </>
          }
          railLabel="Explore International tours"
          tours={internationalTours!}
          sectionTestId="packages-international"
          railTestId="packages-international-rail"
          // Directly under Explore India it needs no top padding of its own (as on the home page).
          className={`bg-white px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8 ${showIndia ? '' : 'pt-16 sm:pt-24'}`.trim()}
        />
      )}

      {!showIndia && !showInternational && (
        <div data-testid="packages-empty" className="mx-auto max-w-xl px-4 py-16 text-center sm:py-24">
          <p className="font-redux-display text-2xl font-medium text-stone-900">No tours match this search yet.</p>
          <p className="mt-3 text-[15px] text-redux-ink-mute">Tell us where and when you want to go, and we will plan the trip around you.</p>
          <Link
            href={customizeHref}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-redux-crimson px-6 py-3.5 text-[15px] font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-redux-crimson-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
          >
            Plan a Customized Tour
          </Link>
        </div>
      )}
    </div>
  );
}
