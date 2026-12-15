'use client';

import { type ReactNode, useRef } from 'react';

import { Award, Headset, MapPin, ShieldCheck, Soup, Star, User } from 'lucide-react';

import type { SiteStatsSummary } from '@/lib/site-stats';
import { CountUpStat, useCountUpTrigger } from './CountUpStat';
import { FeatureBoxRow } from './FeatureBoxRow';
import { Reveal } from './Reveal';

/**
 * Mirrors `StatsBar`'s own id scheme — the single `showFiguresNote` flag
 * gates one footnote for the whole stats band, same pattern, independent id
 * (`StatsBar` is unchanged and still used by `/about-us`, out of scope this
 * round — see this file's own header for why the stats band is duplicated
 * here rather than shared).
 */
const PLACEHOLDER_NOTE_ID = 'why-gty-stats-placeholder-note';

export interface WhyGtyBandProps {
  /** The SAME `SiteStatsSummary` `Hero` renders — one source, never two independently-maintained copies of a figure. */
  stats: SiteStatsSummary;
}

/**
 * Export lines 259-313, tech spec §4.4 (unnumbered row, "Why Travel With
 * GTY?" band). This is where product-spec §5.1 step 4's "Trust strip"
 * content actually renders.
 *
 * "Redux" redesign (brief §8, 2026-11-14) — full replacement of the
 * illustrated-icon design from the previous (2026-11-04) round with the
 * reference's icon-circle pillar grid + an integrated stats band.
 *
 * The stats band ITSELF is a deliberate near-duplicate of `StatsBar`'s
 * hide-logic (per-stat, whole-band, `showFiguresNote`), not a reuse of that
 * component: `StatsBar` is also rendered on `/about-us`, which is out of
 * scope for this round's redesign ("restyle the existing home page (and
 * the shared header/footer)" — not every page), so changing `StatsBar`
 * itself would have restyled that page too. Both read the exact same
 * `SiteStatsSummary` shape from the exact same CRM field — "single source"
 * means the DATA is shared, not that every visual presentation of it must
 * share one component.
 */
const PILLAR_ICONS: readonly ReactNode[] = [
  <MapPin key="curated-yatras" size={22} aria-hidden="true" />,
  <Award key="trusted-since" size={22} aria-hidden="true" />,
  <Headset key="travel-support" size={22} aria-hidden="true" />,
  <Soup key="pure-veg" size={22} aria-hidden="true" />,
  <ShieldCheck key="safe-comfortable" size={22} aria-hidden="true" />,
];

const TRUST_DESCRIPTION = 'Group yatras and family journeys across India and beyond';

/**
 * CRM-migration Step 2: "Trusted Since X Years" reads `yearsExperience`
 * straight from the CRM (the same field the stats band below reads) instead
 * of guessing a number. A value the CRM Owner actually typed needs no
 * asterisk. `undefined` (not yet set) omits the number rather than
 * inventing one — matching the brief's own fallback framing ("Trusted For
 * Years") for exactly that case.
 */
function buildPillars(yearsExperience: string | undefined) {
  return [
    { title: 'Curated Yatras', description: 'Handpicked spiritual journeys & destinations' },
    {
      title: yearsExperience ? `Trusted Since ${yearsExperience} Years` : 'Trusted For Years',
      description: TRUST_DESCRIPTION,
    },
    { title: '24/7 Travel Support', description: "We're with you at every step of your journey" },
    { title: 'Pure Veg Meals', description: 'Hygienic & delicious food on all tours' },
    { title: 'Safe & Comfortable', description: 'Well-planned trips with safety & comfort' },
  ];
}

/** Count length of the "journey so far" figures, from the reference (framer-motion animate, 1.8s ease-out). */
const JOURNEY_COUNT_S = 1.8;

const STATS_ICONS: Record<'happyTravellers' | 'destinations' | 'yearsExperience', ReactNode> = {
  happyTravellers: <User size={20} aria-hidden="true" />,
  destinations: <MapPin size={20} aria-hidden="true" />,
  yearsExperience: <Star size={20} aria-hidden="true" />,
};

/** Desktop columns follow the number of CRM figures shown, so one or two figures stay centred. */
const STATS_GRID_COLS: Record<number, string> = { 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' };

interface StatEntry {
  key: 'happyTravellers' | 'destinations' | 'yearsExperience';
  icon: ReactNode;
  label: string;
  /** Fixed site copy under the label (not CRM data, not editable). */
  note: string;
  value: string | undefined;
}

export function WhyGtyBand({ stats }: WhyGtyBandProps) {
  const pillars = buildPillars(stats.yearsExperience);
  const statsRef = useRef<HTMLDivElement>(null);
  // Brief §A7 (2026-11-14): the same 0-to-X count-up as the hero's stats
  // band, triggered once this band itself (not the pillars above it)
  // scrolls 50% into view.
  const statsInView = useCountUpTrigger(statsRef);

  const allStats: StatEntry[] = [
    { key: 'happyTravellers', icon: STATS_ICONS.happyTravellers, label: 'Happy Travellers', note: 'and counting', value: stats.happyTravellers },
    { key: 'destinations', icon: STATS_ICONS.destinations, label: 'Destinations', note: 'across India & beyond', value: stats.destinations },
    { key: 'yearsExperience', icon: STATS_ICONS.yearsExperience, label: 'Years of Experience', note: 'of trusted yatras', value: stats.yearsExperience },
  ];
  const statCards = allStats.filter((stat) => stat.value !== undefined && stat.value !== '');

  return (
    <section data-testid="section-why-gty-trust-strip" className="bg-white px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <Reveal className="text-center">
        <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-widest2 text-redux-crimson sm:text-sm">
          <span aria-hidden="true" className="h-px w-8 border-t-2 border-dashed border-redux-crimson/50" />
          The GTY Promise
          <span aria-hidden="true" className="h-px w-8 border-t-2 border-dashed border-redux-crimson/50" />
        </span>
        <h2 className="mt-4 font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
          Why Travel With <em className="italic text-redux-crimson">GTY?</em>
        </h2>
      </Reveal>

      {/* Round 4, Part 4: below 768px the five boxes are one horizontal scroll row (see `FeatureBoxRow`). */}
      <FeatureBoxRow
        label="Why travel with GTY"
        items={pillars.map((pillar, index) => ({ key: `pillar-${index}`, icon: PILLAR_ICONS[index], ...pillar }))}
        desktopGridClassName="md:grid-cols-2 lg:grid-cols-5"
        className="mx-auto mt-12 max-w-[1320px]"
      />

      {statCards.length > 0 && (
        <Reveal delay={0.1} className="mx-auto mt-14 max-w-[1320px]">
          {/* Task 2 (2026-12-16): "The journey so far" card, copied from the reference home page's stats card. Figures come from the CRM. */}
          <div
            ref={statsRef}
            role="group"
            aria-label="Guruji Travel Yatra in numbers"
            aria-describedby={stats.showFiguresNote ? PLACEHOLDER_NOTE_ID : undefined}
            data-testid="why-gty-stats"
            className="relative overflow-hidden rounded-[2rem] border border-stone-200/80 bg-gradient-to-b from-redux-cream to-white px-7 py-12 font-redux-sans text-redux-ink sm:px-12 sm:py-14"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap font-redux-sans text-[10px] font-bold uppercase tracking-[0.35em] text-redux-ink-mute"
            >
              The journey so far
            </span>
            {statCards.length > 1 && (
              <svg
                aria-hidden="true"
                viewBox="0 0 600 24"
                preserveAspectRatio="none"
                fill="none"
                className="pointer-events-none absolute left-[16%] right-[16%] top-[74px] hidden h-6 w-[68%] text-redux-crimson/40 sm:block"
              >
                <path d="M0 12C100 -2 200 26 300 12S500 -2 600 12" stroke="currentColor" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
              </svg>
            )}
            {statCards.length > 1 && (
              <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-[34px] top-24 w-px border-l-2 border-dashed border-redux-crimson/25 sm:hidden" />
            )}
            <div className={`relative mt-4 grid gap-10 sm:gap-6 ${STATS_GRID_COLS[statCards.length]}`}>
              {statCards.map((stat, index) => (
                <div
                  key={stat.key}
                  data-testid={`why-gty-stat-${stat.key}`}
                  className="group relative flex gap-5 sm:flex-col sm:items-center sm:gap-0 sm:text-center"
                >
                  <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full border border-redux-crimson/20 bg-white text-redux-crimson shadow-[0_10px_25px_-12px_rgba(220,38,38,0.6)] transition-all duration-500 group-hover:-translate-y-1 group-hover:bg-redux-crimson group-hover:text-white">
                    <span aria-hidden="true" className="absolute inset-0 animate-redux-pulse-ring rounded-full border border-redux-crimson/30 motion-reduce:animate-none" />
                    {stat.icon}
                  </span>
                  <div className="sm:mt-6">
                    <p className="font-redux-display text-5xl font-medium leading-none tracking-tight text-redux-ink sm:text-6xl">
                      <CountUpStat
                        value={stat.value as string}
                        stagger={index * 0.12}
                        start={statsInView}
                        durationS={JOURNEY_COUNT_S}
                        suffixClassName="italic text-redux-crimson"
                      />
                      {stats.showFiguresNote && (
                        <span
                          aria-hidden="true"
                          data-testid={`why-gty-stat-placeholder-${stat.key}`}
                          className="align-super text-base text-redux-crimson"
                        >
                          *
                        </span>
                      )}
                    </p>
                    <p className="mt-3 font-redux-sans text-[11px] font-bold uppercase tracking-[0.25em] text-redux-ink-soft">{stat.label}</p>
                    <p className="mt-1.5 font-redux-display text-base italic text-redux-crimson/80">{stat.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {stats.showFiguresNote && (
            <p id={PLACEHOLDER_NOTE_ID} data-testid="why-gty-stats-placeholder-note" className="mt-3 text-center text-xs text-redux-ink-mute">
              *These figures are pending confirmation and are shown as placeholders.
            </p>
          )}
        </Reveal>
      )}
    </section>
  );
}
