import { Check, X } from 'lucide-react';

import type { CrmTourDeparture, CrmTourDetail } from '@/server/crm/types';
import { formatCrmPrice } from '@/lib/rupees';
import { formatDepartureDate } from '@/components/home/PopularDestinationCard';

import { Accent, SectionHeading, WHITE_CARD } from './SectionHeading';

/**
 * Round 7, Part D: the content boxes between the itinerary and the fares,
 * all in the same white card style on the cream page (Emergent section
 * designs, our fonts): the overview (CRM description and highlights),
 * Group departures, the cancellation policy, and Inclusions & Exclusions as
 * two cards side by side (one column on phones).
 */

export function OverviewSection({ tour, headingId }: { tour: Pick<CrmTourDetail, 'description' | 'highlights'>; headingId: string }) {
  const description = tour.description.trim();
  return (
    <>
      <SectionHeading
        id={headingId}
        eyebrow="Overview"
        title={
          <>
            About this <Accent>tour</Accent>
          </>
        }
      />
      <div className={`mt-8 p-6 sm:p-8 ${WHITE_CARD}`}>
        {description && <p className="whitespace-pre-line text-[15px] leading-relaxed text-redux-ink-soft sm:text-base">{description}</p>}
        {tour.highlights.length > 0 && (
          <ul className={`grid gap-3 sm:grid-cols-2 ${description ? 'mt-6 border-t border-stone-100 pt-6' : ''}`} aria-label="Highlights">
            {tour.highlights.map((highlight) => (
              <li key={highlight} className="flex items-start gap-3 text-sm text-redux-ink-soft sm:text-[15px]">
                <CheckIcon />
                {highlight}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export function DeparturesSection({ departures, headingId }: { departures: CrmTourDeparture[]; headingId: string }) {
  return (
    <>
      <SectionHeading
        id={headingId}
        eyebrow="Group departures"
        title={
          <>
            Upcoming <Accent>departures</Accent>
          </>
        }
      />
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {departures.map((departure) => (
          <li key={departure.date} className="rounded-2xl border border-stone-200 bg-white p-5 transition-all duration-200 hover:border-stone-300 hover:shadow-tour-card-hover">
            <p className="text-base font-bold text-redux-ink">{formatDepartureDate(departure.date)}</p>
            <p className={`mt-1 text-sm font-semibold ${departure.soldOut ? 'text-redux-ink-mute' : 'text-redux-crimson'}`}>
              {departure.soldOut ? 'Sold out' : `${departure.seatsLeft} seats left`}
            </p>
            {departure.price && <p className="mt-2 text-sm text-redux-ink-soft">{formatCrmPrice(departure.price)}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

export function PolicySection({ policy, headingId }: { policy: string; headingId: string }) {
  return (
    <>
      <SectionHeading
        id={headingId}
        eyebrow="Good to know"
        title={
          <>
            Cancellation <Accent>policy</Accent>
          </>
        }
      />
      <div className={`mt-8 p-6 sm:p-8 ${WHITE_CARD}`}>
        <p className="whitespace-pre-line text-[15px] leading-relaxed text-redux-ink-soft">{policy}</p>
      </div>
    </>
  );
}

export function InclusionsSection({ inclusions, exclusions, priceLabel, headingId }: { inclusions: string[]; exclusions: string[]; priceLabel: string | null; headingId: string }) {
  return (
    <>
      <SectionHeading
        id={headingId}
        eyebrow="What's covered"
        title={
          <>
            Inclusions &amp; <Accent>Exclusions</Accent>
          </>
        }
        sub={priceLabel ? `Everything the ${priceLabel} fare takes care of, and what it doesn't.` : "What the fare takes care of, and what it doesn't."}
      />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {inclusions.length > 0 && (
          <ListCard title="What's included" items={inclusions} kind="in" />
        )}
        {exclusions.length > 0 && (
          <ListCard title="What's not included" items={exclusions} kind="out" />
        )}
      </div>
    </>
  );
}

function ListCard({ title, items, kind }: { title: string; items: string[]; kind: 'in' | 'out' }) {
  return (
    <div className={`h-full p-6 sm:p-8 ${WHITE_CARD}`} data-testid={kind === 'in' ? 'inclusions-card' : 'exclusions-card'}>
      <h3 className="flex items-center gap-3 text-lg font-bold text-redux-ink sm:text-xl">
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${kind === 'in' ? 'bg-emerald-50 text-emerald-600' : 'bg-redux-crimson-tint text-redux-crimson'}`}
        >
          {kind === 'in' ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
        </span>
        {title}
      </h3>
      <ul className="mt-5 flex flex-col gap-3">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex items-start gap-3 text-sm text-redux-ink-soft sm:text-[15px]">
            {kind === 'in' ? <CheckIcon /> : <CrossIcon />}
            <span className="min-w-0">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CheckIcon() {
  return (
    <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
      <Check size={12} strokeWidth={3} />
    </span>
  );
}

function CrossIcon() {
  return (
    <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-redux-crimson-tint text-redux-crimson">
      <X size={12} strokeWidth={3} />
    </span>
  );
}
