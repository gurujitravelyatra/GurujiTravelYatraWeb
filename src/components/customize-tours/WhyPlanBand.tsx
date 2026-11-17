import { Award, BadgeIndianRupee, Headset, Route } from 'lucide-react';

import { FeatureBoxRow } from '@/components/home/FeatureBoxRow';
import { Reveal } from '@/components/home/Reveal';

export interface WhyPlanBandProps {
  /** The CRM's own "years of experience" figure ("8+"), the same one the home page shows. Absent -> the line says so without a number. */
  yearsExperience?: string;
}

/**
 * Round 4 (2026-11-18), Part 10c — "Why Plan With Guruji", rebuilt to look
 * and behave like the home page's "Why Travel With GTY?" section:
 *  - same section spacing and 1320px container as the home sections;
 *  - same heading treatment: the dashed-rule eyebrow, then the display
 *    heading with the red italic accent on the last word. The old
 *    handwritten "Your Journey, Our Responsibility" script line did not fit
 *    that style; its words are kept as the eyebrow instead;
 *  - the same cream feature boxes through the shared `FeatureBoxRow`: four in
 *    one row on desktop, the snapping scroll row with the centre-raise and
 *    dots below 768px (Part 4).
 *
 * Icons are line icons from the set the home boxes use (lucide). The old
 * glyphs were filled shapes, and two boxes shared the same "people" glyph.
 */
export function WhyPlanBand({ yearsExperience }: WhyPlanBandProps) {
  const items = [
    {
      key: 'personalized-itineraries',
      icon: <Route size={22} aria-hidden="true" />,
      title: 'Personalized Itineraries',
      description: 'Every trip planned around your dates, pace and budget',
    },
    {
      key: 'best-price-guarantee',
      icon: <BadgeIndianRupee size={22} aria-hidden="true" />,
      title: 'Best Price Guarantee',
      description: 'Clear pricing with no hidden costs',
    },
    {
      key: 'trusted-travel-experts',
      icon: <Award size={22} aria-hidden="true" />,
      title: 'Trusted Travel Experts',
      // The figure is the CRM's (as on the home page), never a typed-in number.
      description: yearsExperience ? `${yearsExperience} years of planning yatras and holidays` : 'Years of planning yatras and holidays',
    },
    {
      key: 'support',
      icon: <Headset size={22} aria-hidden="true" />,
      title: '24/7 Support',
      description: "We're with you before, during and after the trip",
    },
  ];

  return (
    <section data-testid="section-why-plan" className="bg-white px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <Reveal className="text-center">
        <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-widest2 text-redux-crimson sm:text-sm">
          <span aria-hidden="true" className="h-px w-8 border-t-2 border-dashed border-redux-crimson/50" />
          Your Journey, Our Responsibility
          <span aria-hidden="true" className="h-px w-8 border-t-2 border-dashed border-redux-crimson/50" />
        </span>
        <h2 className="mt-4 font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
          Why Plan With <em className="italic text-redux-crimson">Guruji</em>
        </h2>
      </Reveal>

      <FeatureBoxRow
        label="Why plan with Guruji"
        items={items}
        desktopGridClassName="md:grid-cols-2 lg:grid-cols-4"
        className="mx-auto mt-12 max-w-[1320px]"
      />
    </section>
  );
}
