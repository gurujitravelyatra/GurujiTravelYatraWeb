'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import type { CrmItineraryDay } from '@/server/crm/types';

import { Accent, SectionHeading } from './SectionHeading';

/**
 * Round 7, Part D: the day-by-day accordion (Emergent reference, measured):
 * white 16px-corner day cards with a round day badge, "DAY 1" in small red
 * capitals and the day's title; the first day open. A day opens by
 * transitioning `grid-template-rows` from 0fr to 1fr over 300ms ease-out
 * and its chevron turns over. An open card gets a faint red border and
 * shadow. "Expand all" / "Collapse all" sits with the heading.
 *
 * The CRM has no per-day meals or route fields, so there are no day chips;
 * the day's own text (which often states its meals) is shown as written.
 */

export function ItineraryAccordion({ days, headingId }: { days: CrmItineraryDay[]; headingId: string }) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(days.length > 0 ? [days[0].day] : []));
  const baseId = useId();
  const allOpen = days.length > 0 && days.every((day) => open.has(day.day));

  const toggle = (day: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  const toggleAll = () => setOpen(allOpen ? new Set() : new Set(days.map((day) => day.day)));

  return (
    <>
      <SectionHeading
        id={headingId}
        eyebrow="Itinerary"
        title={
          <>
            {days.length} {days.length === 1 ? 'day' : 'days'}, day by <Accent>day</Accent>
          </>
        }
        sub="Tap a day to expand."
        action={
          days.length > 1 ? (
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-full border border-stone-300 px-4 py-2 text-xs font-bold text-redux-ink-soft outline-none transition-colors hover:border-redux-crimson hover:text-redux-crimson focus-visible:ring-2 focus-visible:ring-redux-crimson"
            >
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
          ) : null
        }
      />
      <ol className="mt-8 flex flex-col gap-3" data-testid="itinerary">
        {days.map((day) => {
          const isOpen = open.has(day.day);
          const panelId = `${baseId}-day-${day.day}`;
          return (
            <li
              key={day.day}
              className={`overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none ${
                isOpen ? 'border-redux-crimson/30 shadow-tour-day-open' : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(day.day)}
                  className="flex w-full items-center gap-4 px-4 py-4 text-left outline-none focus-visible:bg-redux-crimson-tint sm:px-6"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-10 w-10 flex-none items-center justify-center rounded-full text-sm font-extrabold transition-colors sm:h-11 sm:w-11 ${
                      isOpen ? 'bg-redux-crimson text-white' : 'bg-redux-crimson-tint text-redux-crimson-dark'
                    }`}
                  >
                    {String(day.day).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-redux-crimson">Day {day.day}</span>
                    <span className="block text-sm font-bold text-redux-ink sm:text-base">{day.title}</span>
                  </span>
                  <ChevronDown
                    size={20}
                    aria-hidden="true"
                    className={`flex-none text-redux-ink-mute transition-transform duration-300 motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-label={`Day ${day.day}`}
                inert={!isOpen}
                className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              >
                <div className="overflow-hidden">
                  <p className="whitespace-pre-line px-4 pb-5 text-sm leading-relaxed text-redux-ink-soft sm:px-6 sm:pl-[84px] sm:text-[15px]">{day.detail}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
