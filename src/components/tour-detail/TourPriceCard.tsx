'use client';

import { ArrowRight, CalendarDays, Moon, Phone } from 'lucide-react';

import type { CrmCategory } from '@/server/crm/types';
import { useModal } from '@/components/modals/modal-context';
import { TourPrice } from '@/components/ui/tour-price';
import { trackEvent } from '@/lib/analytics';

/** The same WhatsApp glyph as the footer's, in the text colour. */
const WHATSAPP_GLYPH = (
  <svg viewBox="0 0 32 32" width="17" height="17" fill="currentColor" aria-hidden="true">
    <path d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.4L3 29l6.8-1.7c1.9 1 4 1.6 6.2 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3zm7.3 18.2c-.3.9-1.8 1.7-2.5 1.8-.6.1-1.4.1-2.3-.2-3.6-1.2-6-4.7-6.2-4.9-.2-.3-1.5-2-1.5-3.9s1-2.8 1.3-3.2c.3-.4.7-.5 1-.5h.7c.2 0 .5 0 .8.6l1 2.4c.1.2.1.4 0 .6l-.4.7c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 1.7 1.3 2 1.4.2.1.4.1.6-.1l.9-1c.2-.2.4-.2.6-.1l2.3 1.1c.3.2.5.3.5.5.1.2.1.9-.4 1.6z" />
  </svg>
);

const OUTLINE_PILL =
  'flex w-full items-center justify-center gap-2 rounded-full border border-gray-300 px-5 py-3 text-sm font-bold text-redux-ink outline-none transition-colors hover:border-gray-400 hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-redux-crimson motion-reduce:transition-none';

export interface TourPriceCardProps {
  tourName: string;
  slug: string;
  category: CrmCategory;
  /** `formatCrmPrice(tour.price)`; `null` hides the "From" line. */
  priceLabel: string | null;
  /** "10 Days / 9 Nights". */
  duration: string;
  /** "Shimla 2N · Kasol 1N" from the CRM route; `''` hides the line. */
  nightsLine: string;
  /** Our WhatsApp link with a message naming this tour. */
  whatsappHref: string;
  phoneTel: string;
  phoneDisplay: string;
}

/**
 * Round 8 (reference, measured 2026-12-10): the price card beside the
 * itinerary (lg and up; the page makes it sticky inside the itinerary
 * section only). Tour name, "From <price> / person", duration and nights per
 * place, then Plan This Trip (our enquiry popup, this tour prefilled),
 * Chat on WhatsApp and the phone number.
 *
 * Grey text uses `redux-ink-mute` where the reference has gray-400 (2.5:1 on
 * white), as Round 7 did. A Group tour's button reads "Enquire Now", the
 * same rule as the header's (`PackageDetailCtas`).
 */
export function TourPriceCard({ tourName, slug, category, priceLabel, duration, nightsLine, whatsappHref, phoneTel, phoneDisplay }: TourPriceCardProps) {
  const { openEnquiry } = useModal();
  const primaryLabel = category === 'Group' ? 'Enquire Now' : 'Plan This Trip';

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(17,24,39,0.25)]" data-testid="tour-price-card">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-redux-ink-mute">{tourName}</p>
      {priceLabel && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 text-sm text-gray-500">
          From
          <TourPrice label={priceLabel} className="text-2xl font-extrabold text-redux-crimson" />
          <span className="text-xs text-redux-ink-mute">/ person</span>
        </p>
      )}
      <ul className="mt-4 space-y-2.5 text-sm font-semibold text-gray-700">
        <li className="flex items-center gap-2.5">
          <CalendarDays size={16} aria-hidden="true" className="shrink-0 text-redux-crimson" />
          {duration}
        </li>
        {nightsLine && (
          <li className="flex items-start gap-2.5" data-testid="tour-price-card-nights">
            <Moon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-redux-crimson" />
            {nightsLine}
          </li>
        )}
      </ul>
      <div className="mt-5 space-y-2.5 border-t border-dashed border-gray-200 pt-5">
        <button
          type="button"
          onClick={() => openEnquiry({ label: 'Package', value: tourName, tourSlug: slug })}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-redux-crimson px-5 py-3 text-sm font-bold text-white outline-none transition-colors hover:bg-redux-crimson-dark focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          {primaryLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('whatsapp_click', { location: 'tour-price-card' })}
          className={OUTLINE_PILL}
        >
          <span className="text-[#25D366]">{WHATSAPP_GLYPH}</span>
          Chat on WhatsApp
        </a>
        <a href={`tel:${phoneTel}`} onClick={() => trackEvent('call_click', { location: 'tour-price-card' })} className={OUTLINE_PILL}>
          <Phone size={16} aria-hidden="true" />
          {phoneDisplay}
        </a>
      </div>
    </div>
  );
}
