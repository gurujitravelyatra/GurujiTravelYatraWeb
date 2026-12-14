import type { Metadata } from 'next';
import Link from 'next/link';

import { SiteShell } from '@/components/layout/SiteShell';
import { DeparturesBrowser } from '@/components/departures/DeparturesBrowser';
import { loadUpcomingDepartures } from '@/server/departures/load-departures';

export const metadata: Metadata = {
  title: 'Upcoming Departures',
  description: 'Fixed departure dates for Guruji Travel Yatra tours, month by month, with prices and seat availability. Enquire about any date.',
  alternates: { canonical: '/departures' },
};

/** Reads the CRM on request, like every page built on `SiteShell` (see `src/app/page.tsx`). */
export const dynamic = 'force-dynamic';

/**
 * Round 10, section 2: every upcoming departure, month by month. With no
 * upcoming dates (or the CRM down) the page says so in one line instead of
 * showing an empty list.
 */
export default async function DeparturesPage() {
  const { months } = await loadUpcomingDepartures();
  const withDates = months.filter((month) => month.departures.length > 0);

  return (
    <SiteShell activePath="/departures" pageLabel="Upcoming Departures">
      <div className="-mt-[104px] bg-redux-cream pt-[104px] font-redux-sans sm:-mt-[112px] sm:pt-[112px]" data-testid="departures-page">
        <div className="mx-auto max-w-[1320px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 py-4 text-sm text-redux-ink-mute">
            <Link href="/" className="rounded text-redux-ink-mute transition-colors hover:text-redux-crimson">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-redux-ink-soft">
              Departures
            </span>
          </nav>
          <header className="mt-2 max-w-3xl sm:mt-4">
            <span className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest2 text-redux-crimson">
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-redux-crimson" />
              Fixed dates
            </span>
            <h1 className="mt-3 font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
              Upcoming <em className="italic text-redux-crimson">departures</em>
            </h1>
            <p className="mt-4 max-w-[38rem] text-base leading-relaxed text-redux-ink-soft">
              Every fixed tour date, month by month. Pick a date and send us an enquiry.
            </p>
          </header>
          {withDates.length > 0 ? (
            <DeparturesBrowser months={withDates} />
          ) : (
            <p className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-8 text-center text-sm text-redux-ink-mute" data-testid="departures-empty">
              No fixed departures are listed right now. <Link href="/tour-packages" className="font-semibold text-redux-crimson underline-offset-2 hover:underline">See all tour packages</Link>.
            </p>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
