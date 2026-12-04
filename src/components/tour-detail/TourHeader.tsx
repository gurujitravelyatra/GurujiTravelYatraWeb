import { Clock, MapPin, Tag } from 'lucide-react';

import type { CrmTourDetail } from '@/server/crm/types';
import { formatTourDuration } from '@/lib/duration';
import { formatCrmPrice } from '@/lib/rupees';
import { splitTourName } from '@/lib/tour-detail';
import { PriceOnRequest } from '@/components/ui/price-on-request';
import { TourPrice } from '@/components/ui/tour-price';
import { PackageDetailCtas } from '@/components/tour-packages/PackageDetailCtas';

/**
 * Round 7, Part B: the tour header, below the gallery (Emergent reference,
 * measured; our fonts and red). Eyebrow with a short red line, the name in
 * Playfair with the last word in red italic, the CRM's short description as
 * an italic tagline, chips for what the CRM actually has, and "Starting
 * from" with the two buttons on the right (stacked, full width on phones).
 *
 * No meals chip: the CRM has no meals field.
 */

const CHIP = 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold';

/** The CRM text without quotes of its own, so the curly ones are not doubled. */
function taglineText(text: string): string {
  return text.trim().replace(/^["“”']+|["“”']+$/g, '').trim();
}

export function TourHeader({ tour }: { tour: CrmTourDetail }) {
  const { lead, accent } = splitTourName(tour.name);
  const tagline = taglineText(tour.shortDescription);
  const priceLabel = formatCrmPrice(tour.price);
  // Always null in today's CRM contract; shown as "Ex. <city>" if the CRM ever fills it.
  const departureCity = (tour.departureCity as string | null)?.trim();

  return (
    <header className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-10" data-testid="tour-header">
      <div className="min-w-0">
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-redux-crimson">
          <span aria-hidden="true" className="h-px w-6 flex-none bg-redux-crimson" />
          Guruji Travel Yatra · Tour Package
        </p>
        <h1 className="mt-4 break-words font-redux-display text-[clamp(2.5rem,5vw,4rem)] font-medium leading-[1.05] tracking-tight text-redux-ink">
          {lead && <>{lead} </>}
          <em className="italic text-redux-crimson">{accent}</em>
        </h1>
        {tagline && (
          <p className="mt-3 font-redux-display text-lg italic text-redux-ink-mute sm:text-xl" data-testid="tour-tagline">
            &ldquo;{tagline}&rdquo;
          </p>
        )}
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tour facts">
          <li className={`${CHIP} border-red-100 bg-redux-crimson-tint text-redux-crimson-dark`}>
            <Clock size={16} aria-hidden="true" />
            {formatTourDuration(tour.durationDays, tour.durationNights)}
          </li>
          {tour.category && (
            <li className={`${CHIP} border-stone-200 bg-white text-redux-ink-soft`}>
              <Tag size={16} aria-hidden="true" />
              {tour.category}
            </li>
          )}
          {departureCity && (
            <li className={`${CHIP} border-stone-200 bg-white text-redux-ink-soft`}>
              <MapPin size={16} aria-hidden="true" />
              Ex. {departureCity}
            </li>
          )}
        </ul>
      </div>

      <div className="flex w-full flex-col gap-4 lg:w-auto lg:flex-none lg:items-end">
        <div className="lg:text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-redux-ink-mute">Starting from</p>
          {priceLabel ? (
            <p className="mt-0.5 flex items-baseline gap-1.5 lg:justify-end">
              <TourPrice label={priceLabel} className="text-3xl tracking-tight text-redux-crimson sm:text-4xl" />
              <span className="text-sm text-redux-ink-mute">/ person</span>
            </p>
          ) : (
            <p className="mt-1">
              <PriceOnRequest />
            </p>
          )}
        </div>
        <PackageDetailCtas packageName={tour.name} slug={tour.slug} hasBrochure={tour.hasBrochure} category={tour.category} />
      </div>
    </header>
  );
}
