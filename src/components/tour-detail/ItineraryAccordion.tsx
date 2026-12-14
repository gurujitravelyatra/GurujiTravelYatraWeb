'use client';

import { useEffect, useId, useState } from 'react';
import { ChevronDown, Route, Utensils } from 'lucide-react';

import type { CrmItineraryDay } from '@/server/crm/types';
import { dayCardContent } from '@/lib/tour-detail';
import { Reveal } from '@/components/home/Reveal';

import { Accent, SectionHeading } from './SectionHeading';

/** Round 8 scroll reveal (brief section 4): fade in and rise 14px over 450ms, once. */
export const TOUR_REVEAL = { fade: true, distance: 14, duration: 0.45 } as const;
/** Round 8: day cards stagger by 70ms; capped so a card far down the list never waits long. */
const STAGGER_S = 0.07;
const MAX_STAGGER_STEPS = 4;

/** Round 10: the route strip asks for a day to be opened with this window event (`detail` is the day number). */
export const OPEN_ITINERARY_DAY_EVENT = 'gty:open-itinerary-day';
/** Round 10: the id of a day card, the route strip's scroll target. */
export const itineraryDayId = (day: number) => `itinerary-day-${day}`;

/**
 * Round 8 (reference, measured 2026-12-10): the day-by-day accordion. Each
 * day is a white 16px-corner card: a round two-digit badge (red when open,
 * light red when closed), "DAY 1" in small red capitals and the CRM title as
 * written (one line, truncated). The body opens by transitioning
 * `grid-template-rows` 0fr → 1fr over 300ms ease-out and the chevron turns
 * over. Under the text: a route chip (the day's `from` → `to` · `mode`) and a
 * meals chip (the day's `meals`, or its "Meals :" line, see
 * `dayCardContent()`); each hides when the day has nothing for it.
 *
 * Day 1 is open by default. Everything animated is off with reduced motion.
 */
export function ItineraryAccordion({ days, headingId }: { days: CrmItineraryDay[]; headingId: string }) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(days.length > 0 ? [days[0].day] : []));
  const baseId = useId();
  const allOpen = days.length > 0 && days.every((day) => open.has(day.day));
  const cards = days.map((day) => ({ day, content: dayCardContent(day) }));
  // "Meals and route for every leg" is only said when the days really carry both (never claim what is not shown).
  const hasMealsAndRoute = cards.some(({ content }) => content.leg) && cards.some(({ content }) => content.meals);

  const toggle = (day: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  useEffect(() => {
    const openDay = (event: Event) => {
      const day = (event as CustomEvent<unknown>).detail;
      if (typeof day !== 'number') return;
      setOpen((current) => (current.has(day) ? current : new Set(current).add(day)));
    };
    window.addEventListener(OPEN_ITINERARY_DAY_EVENT, openDay);
    return () => window.removeEventListener(OPEN_ITINERARY_DAY_EVENT, openDay);
  }, []);

  const toggleAll = () => setOpen(allOpen ? new Set() : new Set(days.map((day) => day.day)));

  return (
    <>
      <Reveal {...TOUR_REVEAL}>
        <SectionHeading
          id={headingId}
          eyebrow="Itinerary"
          title={
            <>
              {days.length} {days.length === 1 ? 'day' : 'days'}, day by <Accent>day</Accent>
            </>
          }
          sub={hasMealsAndRoute ? 'Tap a day to expand. Meals and route for every leg, exactly as planned.' : 'Tap a day to expand.'}
          action={
            days.length > 1 ? (
              <button
                type="button"
                onClick={toggleAll}
                className="rounded-full border border-gray-300 px-4 py-2 text-xs font-bold text-redux-ink-soft outline-none transition-colors hover:border-gray-400 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-redux-crimson motion-reduce:transition-none"
              >
                {allOpen ? 'Collapse all' : 'Expand all'}
              </button>
            ) : null
          }
        />
      </Reveal>
      <ol className="mt-8 flex flex-col gap-3" data-testid="itinerary">
        {cards.map(({ day, content }, index) => {
          const isOpen = open.has(day.day);
          const panelId = `${baseId}-day-${day.day}`;
          return (
            <li key={day.day} id={itineraryDayId(day.day)} className="scroll-mt-[150px] sm:scroll-mt-[156px]">
              <Reveal {...TOUR_REVEAL} delay={Math.min(index, MAX_STAGGER_STEPS) * STAGGER_S}>
                <div
                  data-testid="day-card"
                  data-open={isOpen ? '' : undefined}
                  className={`overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none ${
                    isOpen ? 'border-redux-crimson/30 shadow-tour-day-open' : 'border-gray-200 hover:border-gray-300'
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
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold transition-colors duration-300 motion-reduce:transition-none sm:h-11 sm:w-11 ${
                          isOpen ? 'bg-redux-crimson text-white' : 'bg-redux-crimson-tint text-redux-crimson-dark'
                        }`}
                      >
                        {String(day.day).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-redux-crimson">Day {day.day}</span>
                        <span className="block truncate text-sm font-bold text-redux-ink sm:text-base">{day.title}</span>
                      </span>
                      <ChevronDown
                        size={20}
                        aria-hidden="true"
                        className={`shrink-0 text-redux-ink-mute transition-transform duration-300 motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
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
                      <div className="border-t border-dashed border-gray-100 px-4 pb-5 pt-4 sm:px-6 sm:pl-20">
                        {content.detail && <p className="whitespace-pre-line text-sm leading-relaxed text-gray-600 sm:text-[15px]">{content.detail}</p>}
                        {(content.leg || content.meals) && (
                          <ul className="mt-3.5 flex flex-wrap gap-2" aria-label={`Day ${day.day} details`}>
                            {content.leg && (
                              <li data-testid="day-route" className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-600">
                                <Route size={13} aria-hidden="true" />
                                {content.leg}
                              </li>
                            )}
                            {content.meals && (
                              <li
                                data-testid="day-meals"
                                data-source={content.meals.source}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                                  content.meals.hasMeals ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-gray-50 text-gray-500'
                                }`}
                              >
                                <Utensils size={13} aria-hidden="true" />
                                Meals : {content.meals.text}
                              </li>
                            )}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </>
  );
}
