'use client';

import { useState } from 'react';
import { Calculator, Info, Minus, Plus, Ticket } from 'lucide-react';

import { formatCrmPrice } from '@/lib/rupees';
import { childAgeRange, fareClasses, type FareTier } from '@/lib/tour-detail';
import { TourPrice } from '@/components/ui/tour-price';
import { useHorizontalRail } from '@/components/home/useHorizontalRail';

import { Accent, SectionHeading } from './SectionHeading';

/**
 * Round 7, Part E: fares, now at the end of the page (Emergent reference,
 * measured; it has them right after the header). Fare cards from the CRM's
 * pricing tiers, then a quick fare estimate.
 *
 * - No "MOST POPULAR" tab: the CRM has no "popular" field, and the brief
 *   says not to invent one.
 * - Adult / Child comes from the tier's own words (the CRM has no field
 *   for it), see `fareTiers()`.
 * - Totals use the CRM prices only. The calculator is hidden when there is
 *   no adult tier to multiply.
 * - Phones: the cards are a swipe row with the home page rail behaviour
 *   (snap, drag, arrow keys); md and up, a 2 / 4 column grid.
 */

export interface FaresSectionProps {
  tiers: FareTier[];
  currency: string;
  headingId: string;
}

const ADULT_DEFAULT = 2;
const MAX_TRAVELLERS = 20;

function money(amount: number, currency: string): string {
  return formatCrmPrice({ amount, currency }) ?? '';
}

export function FaresSection({ tiers, currency, headingId }: FaresSectionProps) {
  const range = childAgeRange(tiers);
  const { rowProps } = useHorizontalRail<HTMLUListElement>([tiers]);

  return (
    <>
      <SectionHeading
        id={headingId}
        eyebrow="Pricing"
        title={
          <>
            Fares that fit every <Accent>pocket</Accent>
          </>
        }
        sub={`Per-person package fares.${range ? ` Children aged ${range.min} to ${range.max} years have their own fare.` : ''}`}
      />

      <ul
        {...rowProps}
        role="list"
        aria-label="Fares"
        data-testid="fare-cards"
        className="no-scrollbar -mx-4 mt-8 flex snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-4 pt-1 outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson/40 data-[dragging]:cursor-grabbing data-[dragging]:select-none data-[dragging]:snap-none sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-4"
      >
        {tiers.map((tier) => (
          <li key={tier.id} className="w-[min(78vw,300px)] flex-none snap-start md:w-auto">
            <FareCard tier={tier} currency={currency} />
          </li>
        ))}
      </ul>

      <FareEstimator tiers={tiers} currency={currency} />
    </>
  );
}

function FareCard({ tier, currency }: { tier: FareTier; currency: string }) {
  const child = tier.kind === 'child';
  const subline = child ? tier.ageNote : tier.note;
  return (
    <div
      data-testid="fare-card"
      className="relative h-full rounded-2xl border border-stone-200 bg-white p-5 transition-all duration-200 hover:border-stone-300 hover:shadow-tour-card-hover motion-reduce:transition-none sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <span aria-hidden="true" className="rounded-xl bg-stone-50 p-2 text-redux-ink-mute">
          <Ticket size={18} />
        </span>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${child ? 'bg-red-100 text-redux-crimson-dark' : 'bg-stone-100 text-redux-ink-soft'}`}
          data-testid="fare-kind"
        >
          {child ? 'Child' : 'Adult'}
        </span>
      </div>
      <h3 className="mt-4 text-base font-bold text-redux-ink">{tier.name}</h3>
      {subline && <p className="text-xs font-semibold text-redux-ink-mute">{subline}</p>}
      <p className="mt-3">
        <TourPrice label={money(tier.amount, currency)} className="text-2xl tracking-tight text-redux-crimson sm:text-3xl" />
      </p>
      <p className="text-xs text-redux-ink-mute">per person</p>
    </div>
  );
}

function Stepper({ label, value, min, onChange, noun }: { label: string; value: number; min: number; onChange: (value: number) => void; noun: string }) {
  const buttonClass =
    'grid h-8 w-8 place-items-center rounded-lg text-redux-ink-mute outline-none transition-colors hover:bg-stone-100 hover:text-redux-ink focus-visible:ring-2 focus-visible:ring-redux-crimson disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="min-w-0 lg:flex-1">
      <p className="text-xs font-semibold text-redux-ink-mute">{label}</p>
      <div className="mt-1.5 flex items-center justify-between rounded-xl border border-stone-200 bg-white px-2 py-1.5">
        <button type="button" aria-label={`Fewer ${noun}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className={buttonClass}>
          <Minus size={16} aria-hidden="true" />
        </button>
        <output aria-live="polite" className="text-lg font-bold text-redux-ink tabular-nums">
          {value}
        </output>
        <button type="button" aria-label={`More ${noun}`} disabled={value >= MAX_TRAVELLERS} onClick={() => onChange(Math.min(MAX_TRAVELLERS, value + 1))} className={buttonClass}>
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function FareEstimator({ tiers, currency }: { tiers: FareTier[]; currency: string }) {
  const classes = fareClasses(tiers);
  const range = childAgeRange(tiers);
  const [adults, setAdults] = useState(ADULT_DEFAULT);
  const [children, setChildren] = useState(0);
  const [classKey, setClassKey] = useState(classes[0]?.key ?? '');

  if (classes.length === 0) return null;

  const selected = classes.find((item) => item.key === classKey) ?? classes[0];
  const anyChildFare = classes.some((item) => item.child !== null);
  const childPriced = selected.child !== null;
  const total = adults * selected.adult + (childPriced ? children * (selected.child ?? 0) : 0);
  const childOnEnquiry = children > 0 && !childPriced;

  return (
    <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-gty-soft sm:p-7" data-testid="fare-estimator">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="rounded-xl bg-redux-crimson p-2 text-white">
          <Calculator size={18} />
        </span>
        <h3 className="text-base font-bold text-redux-ink sm:text-lg">Quick fare estimate</h3>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:flex lg:items-end">
        <Stepper label={range ? `Adults (${range.max + 1}+ yrs)` : 'Adults'} value={adults} min={1} onChange={setAdults} noun="adults" />
        {anyChildFare && <Stepper label={range ? `Children (${range.min}–${range.max} yrs)` : 'Children'} value={children} min={0} onChange={setChildren} noun="children" />}

        {classes.length > 1 && (
          <div className="min-w-0 sm:col-span-2 lg:flex-[1.3]">
            <p id="fare-class-label" className="text-xs font-semibold text-redux-ink-mute">
              Class
            </p>
            <div
              role="radiogroup"
              aria-labelledby="fare-class-label"
              className={`mt-1.5 grid gap-1 rounded-xl border border-stone-200 bg-white p-1 ${classes.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
            >
              {classes.map((item) => {
                const active = item.key === selected.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setClassKey(item.key)}
                    className={`min-h-[38px] rounded-lg px-3 py-2 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-redux-crimson ${
                      active ? 'bg-redux-crimson text-white' : 'text-redux-ink-soft hover:bg-stone-50'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white px-5 py-3 text-right shadow-sm ring-1 ring-stone-200 sm:col-span-2 lg:min-w-44 lg:flex-none" data-testid="fare-total">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-redux-ink-mute">Estimated total</p>
          <p aria-live="polite">
            <TourPrice label={money(total, currency)} className="text-2xl tracking-tight text-redux-crimson" />
          </p>
          {childOnEnquiry && <p className="text-xs text-redux-ink-mute">+ child fare on enquiry</p>}
        </div>
      </div>

      <p className="mt-4 flex items-start gap-1.5 text-xs text-redux-ink-mute">
        <Info size={14} aria-hidden="true" className="mt-px flex-none" />
        <span>
          Estimate only - final quote on enquiry.
          {range && ` Child fare applies to ages ${range.min} to ${range.max} years.`}
        </span>
      </p>
    </div>
  );
}
