'use client';

import type { CrmCategory } from '@/server/crm/types';
import { useModal } from '@/components/modals/modal-context';
import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';

export interface PackageDetailCtasProps {
  packageName: string;
  /** `CrmTourDetail.slug` — threaded through so the CRM lead lands on this exact tour (`CrmEnquiryRequest.tourSlug`), not just a display string. */
  slug: string;
  /** `CrmTourCard.hasBrochure` — hides the button entirely rather than opening a flow for a brochure that does not exist. */
  hasBrochure: boolean;
  /** Drives the primary CTA's label — see the component header. */
  category: CrmCategory;
}

/**
 * "Enquire Now"/"Plan This Trip" + "Download Brochure" CTAs on the tour
 * detail page, opening the shared modals with `{ label: 'Package', value:
 * <this tour name>, tourSlug: <this tour's slug> }` context — never
 * re-asking the visitor what they already clicked.
 *
 * CRM-migration Step 2: "Download Brochure" is now conditional on
 * `hasBrochure`. It used to render unconditionally regardless of whether a
 * real PDF existed.
 *
 * User decision (2026-11-14, Trip Finder business rules, item 1): a
 * non-Group tour has no fixed departure to "enquire" about yet — hotels and
 * tickets are only confirmed after the visitor reaches out — so its
 * primary CTA reads "Plan This Trip" instead of "Enquire Now". Both open
 * the exact same enquiry modal; only the label differs.
 */
export function PackageDetailCtas({ packageName, slug, hasBrochure, category }: PackageDetailCtasProps) {
  const { openEnquiry, openBrochure } = useModal();
  const context = { label: 'Package', value: packageName, tourSlug: slug };
  const primaryLabel = category === 'Group' ? 'Enquire Now' : 'Plan This Trip';
  const rootRef = useRef<HTMLDivElement>(null);

  // Round 7: while these buttons are on screen, the phone Call / WhatsApp / Enquire bar (same actions) slides away,
  // so it never covers them; it comes back once they scroll out of view. See `html[data-hide-mobile-bar]` in globals.css.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const html = document.documentElement;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) html.dataset.hideMobileBar = '';
      else delete html.dataset.hideMobileBar;
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      delete html.dataset.hideMobileBar;
    };
  }, []);

  // Round 7, Part B (Emergent header, measured): red pill + outline pill, 46px tall, full width on phones.
  return (
    <div ref={rootRef} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:justify-end">
      <button
        type="button"
        onClick={() => openEnquiry(context)}
        className="group inline-flex items-center justify-center gap-2 rounded-full bg-redux-crimson px-6 py-3 text-sm font-bold text-white shadow-sm outline-none transition-colors hover:bg-redux-crimson-dark focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
      >
        {primaryLabel}
        <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </button>
      {hasBrochure && (
        <button
          type="button"
          onClick={() => openBrochure(context)}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-bold text-redux-ink outline-none transition-colors hover:border-redux-crimson hover:text-redux-crimson focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
        >
          Download Brochure
          <ArrowDown size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
