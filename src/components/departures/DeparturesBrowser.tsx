'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import type { CrmCategory } from '@/server/crm/types';
import { dateParts, nightsDays, type DepartureMonth, type UpcomingDeparture } from '@/lib/departures';
import { formatCrmPrice } from '@/lib/rupees';
import { cn } from '@/lib/utils';
import { PhotoPlaceholder } from '@/components/ui/photo-placeholder';

import { DepartureEnquireButton, SeatStatusPill } from './DepartureBits';

type CategoryFilter = CrmCategory | 'All';

/**
 * Round 10, section 2: the body of /departures. Category chips on top, then
 * every month stacked with its own heading. Each date is a row on desktop
 * (date, tour, duration, price, status, "Enquire") and a card on phones (the
 * same element, laid out as a grid that changes at md).
 */
export function DeparturesBrowser({ months }: { months: DepartureMonth[] }) {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const categories = useMemo(() => {
    const found = new Set<CrmCategory>();
    for (const month of months) for (const departure of month.departures) found.add(departure.category);
    return [...found];
  }, [months]);
  const visible = useMemo(
    () =>
      months
        .map((month) => ({ ...month, departures: category === 'All' ? month.departures : month.departures.filter((departure) => departure.category === category) }))
        .filter((month) => month.departures.length > 0),
    [months, category]
  );
  const count = visible.reduce((total, month) => total + month.departures.length, 0);

  return (
    <div className="mt-8 sm:mt-10">
      {categories.length > 1 && (
        <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" data-testid="departure-category-chips">
          {(['All', ...categories] as CategoryFilter[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
              className={cn(
                'shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold transition-colors duration-200',
                category === item ? 'border-redux-crimson bg-redux-crimson text-white' : 'border-stone-300 bg-white text-stone-700 hover:border-redux-crimson hover:text-redux-crimson'
              )}
            >
              {item === 'All' ? 'All tours' : item}
            </button>
          ))}
        </div>
      )}
      <p aria-live="polite" className="mt-3 text-sm text-redux-ink-mute">
        {count} upcoming {count === 1 ? 'departure' : 'departures'}
      </p>

      <div className="mt-6 flex flex-col gap-12">
        {visible.map((month) => (
          <section key={month.month} aria-labelledby={`month-${month.month}`} data-testid="departure-month">
            <h2 id={`month-${month.month}`} className="font-redux-display text-3xl font-medium tracking-tight text-stone-900">
              {month.label}
            </h2>
            <div className="mt-4 hidden grid-cols-[110px_minmax(0,1fr)_100px_150px_130px_110px] gap-4 px-5 text-xs font-bold uppercase tracking-widest2 text-redux-ink-mute md:grid" aria-hidden="true">
              <span>Date</span>
              <span>Tour</span>
              <span>Duration</span>
              <span>Price</span>
              <span>Status</span>
              <span />
            </div>
            <ul className="mt-3 grid gap-4 sm:grid-cols-2 md:grid-cols-1 md:gap-3">
              {month.departures.map((departure) => (
                <DepartureListItem key={departure.key} departure={departure} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function DepartureListItem({ departure }: { departure: UpcomingDeparture }) {
  const parts = dateParts(departure.date);
  const price = formatCrmPrice(departure.price);
  const soldOut = departure.status === 'sold-out';
  return (
    <li
      data-testid="departure-row"
      data-sold-out={soldOut ? '' : undefined}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-[0_20px_50px_-30px_rgba(28,25,23,0.25)] md:grid md:grid-cols-[110px_minmax(0,1fr)_100px_150px_130px_110px] md:items-center md:gap-4 md:rounded-2xl md:px-5 md:py-3 md:shadow-none',
        soldOut && 'opacity-60'
      )}
    >
      {/* Phones: cover photo with the date block on it. Desktop: the date as the first column. */}
      <div className="relative aspect-[39/20] md:hidden">
        <PhotoPlaceholder photoKey={departure.name} imageUrl={departure.coverImageUrl} alt={departure.coverImageAlt} sizes="(min-width: 640px) 45vw, 100vw" widths={[400, 640, 960]} className={cn('h-full w-full', soldOut && 'grayscale')} />
      </div>
      {parts && (
        <p className="absolute left-3 top-3 flex min-w-[56px] flex-col items-center rounded-2xl bg-white px-2.5 py-1.5 text-center shadow-lg md:static md:min-w-0 md:flex-row md:items-baseline md:gap-1.5 md:bg-transparent md:p-0 md:text-left md:shadow-none">
          <span className="text-[11px] font-bold uppercase leading-tight tracking-wide text-redux-crimson md:order-3">{parts.weekday}</span>
          <span className="font-redux-display text-[28px] font-semibold leading-none text-stone-900 tabular-nums md:order-1 md:text-2xl">{parts.day}</span>
          <span className="text-[11px] font-bold uppercase leading-tight tracking-wide text-redux-ink-mute md:order-2 md:text-sm md:normal-case md:tracking-normal">{parts.month}</span>
        </p>
      )}
      <div className="flex min-w-0 flex-col p-4 pb-0 md:p-0">
        <Link href={`/tour-packages/${departure.slug}#departures`} className="truncate font-marketing text-base font-bold text-stone-900 transition-colors hover:text-redux-crimson">
          {departure.name}
        </Link>
        {(departure.primaryPlace || departure.note) && (
          <span className="mt-0.5 truncate text-[13px] text-redux-ink-mute" title={departure.note || undefined}>
            {[departure.primaryPlace, departure.note].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-2 md:contents">
        <span className="text-sm font-semibold text-redux-ink-soft">{nightsDays(departure.durationNights, departure.durationDays)}</span>
        <span className="text-sm text-redux-ink-mute">
          {price ? (
            <>
              From <span className="font-bold text-redux-crimson">{price}</span>
              <span className="md:block md:text-xs"> / person</span>
            </>
          ) : (
            'Price on request'
          )}
        </span>
        <span className="md:min-h-0">
          <SeatStatusPill status={departure.status} />
        </span>
      </div>
      <div className={cn('p-4 md:flex md:justify-end md:p-0', soldOut && 'pt-2')}>
        {!soldOut && <DepartureEnquireButton tourName={departure.name} tourSlug={departure.slug} date={departure.date} className="w-full md:w-auto" />}
      </div>
    </li>
  );
}
