'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';

import type { DepartureMonth } from '@/lib/departures';
import { cn } from '@/lib/utils';
import { Reveal } from '@/components/home/Reveal';
import { RowFade } from '@/components/home/RowFade';
import { RAIL_ARROW_CLASS, useHorizontalRail } from '@/components/home/useHorizontalRail';

import { DepartureCard } from './DepartureCard';

const CARD_WIDTH =
  'w-[clamp(230px,66vw,280px)] flex-none snap-start md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]';

/**
 * Round 10, section 2: the home page's "Upcoming departures". Month tabs (a
 * sideways-scrolling pill row) from the CRM's `months`; the first month that
 * has departures starts selected. The selected month's dates are a
 * horizontal card row, the same row as the home tour rails (snap, arrows on
 * desktop only when it overflows). The page renders nothing at all when
 * there is no upcoming departure (see `app/page.tsx`).
 */
export function UpcomingDeparturesSection({ months }: { months: DepartureMonth[] }) {
  const firstWithDates = months.find((month) => month.departures.length > 0)?.month ?? months[0]?.month ?? '';
  const [selected, setSelected] = useState(firstWithDates);
  const current = months.find((month) => month.month === selected) ?? months[0];
  const departures = current?.departures ?? [];
  const { edges, scrollByView, rowProps } = useHorizontalRail<HTMLUListElement>([selected]);
  const baseId = useId();

  if (!current) return null;

  const tabId = (month: string) => `${baseId}-tab-${month}`;
  const panelId = `${baseId}-panel`;

  return (
    <section data-testid="upcoming-departures" aria-labelledby={`${baseId}-heading`} className="bg-redux-cream px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-[1320px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <span className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest2 text-redux-crimson">
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-redux-crimson" />
              Fixed dates
            </span>
            <h2 id={`${baseId}-heading`} className="mt-3 font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
              Upcoming <em className="italic text-redux-crimson">departures</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="flex items-center gap-3">
            <Link
              href="/departures"
              className="group inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-800 transition-all duration-300 hover:-translate-y-0.5 hover:border-redux-crimson hover:bg-redux-crimson hover:text-white"
            >
              View all departures
              <ArrowUpRight size={16} aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            {edges.overflow && (
              <span className="hidden items-center gap-2 md:flex">
                <button type="button" aria-label="Previous departures" disabled={edges.atStart} onClick={() => scrollByView(-1)} className={RAIL_ARROW_CLASS}>
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next departures" disabled={edges.atEnd} onClick={() => scrollByView(1)} className={RAIL_ARROW_CLASS}>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </span>
            )}
          </Reveal>
        </div>

        <div role="tablist" aria-label="Departure month" className="no-scrollbar -mx-4 mt-8 flex snap-x snap-proximity gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 md:mx-0 md:px-0" data-testid="departure-month-tabs">
          {months.map((month) => {
            const active = month.month === current.month;
            return (
              <button
                key={month.month}
                id={tabId(month.month)}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={panelId}
                tabIndex={active ? 0 : -1}
                onClick={() => setSelected(month.month)}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                  event.preventDefault();
                  const index = months.findIndex((item) => item.month === month.month);
                  const next = months[(index + (event.key === 'ArrowRight' ? 1 : months.length - 1)) % months.length];
                  setSelected(next.month);
                  document.getElementById(tabId(next.month))?.focus();
                }}
                className={cn(
                  'shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold transition-colors duration-200',
                  active ? 'border-redux-crimson bg-redux-crimson text-white' : 'border-stone-300 bg-white text-stone-700 hover:border-redux-crimson hover:text-redux-crimson'
                )}
              >
                {month.label}
                <span className={cn('ml-1.5 text-xs font-semibold', active ? 'text-white/80' : 'text-redux-ink-mute')}>{month.departures.length}</span>
              </button>
            );
          })}
        </div>

        <RowFade className="mt-8">
          <div id={panelId} role="tabpanel" aria-labelledby={tabId(current.month)}>
            {departures.length > 0 ? (
              <ul
                {...rowProps}
                role="list"
                aria-label={`Departures in ${current.label}`}
                data-testid="departures-row"
                className="no-scrollbar -mx-4 -mb-14 -mt-4 flex snap-x snap-proximity list-none gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-14 pt-4 outline-none [-webkit-overflow-scrolling:touch] focus-visible:ring-2 focus-visible:ring-redux-crimson/40 data-[dragging]:cursor-grabbing data-[dragging]:select-none data-[dragging]:snap-none sm:-mx-6 sm:scroll-px-6 sm:px-6 md:-mx-5 md:-mb-20 md:scroll-px-5 md:gap-5 md:px-5 md:pb-20"
              >
                {departures.map((departure, index) => (
                  <li key={departure.key} className={CARD_WIDTH}>
                    <DepartureCard departure={departure} priority={index < 2} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-8 text-center text-sm text-redux-ink-mute">No departures in {current.label} yet.</p>
            )}
          </div>
        </RowFade>
      </div>
    </section>
  );
}
