'use client';

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

import type { SiteStatsSummary } from '@/lib/site-stats';
import { cloudinaryDisplayUrl, safeMediaUrl } from '@/lib/cloudinary-url';
import { CountUpStat, useCountUpTrigger } from './CountUpStat';
import { HeroCtas } from './HeroCtas';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Mirrors `StatsBar`'s `stats-placeholder-note` id scheme — the same
 * single-flag note, not a per-stat marker (CRM-migration decision 1/3
 * retired the per-figure placeholder system).
 */
const PLACEHOLDER_NOTE_ID = 'hero-stats-placeholder-note';

export interface HeroProps {
  /** `site.settings.heroHeadline` from `GET /public/site` — `null` until the Owner sets it. */
  headline: string | null;
  /**
   * Accepted for backward compatibility with `page.tsx`'s existing plumbing
   * but no longer rendered — brief §A4 (2026-11-14) made the subtext a fixed
   * line, deliberately not CRM-sourced, overriding the earlier decision (see
   * `DEFAULT_SUBTEXT`'s own comment below for why).
   */
  subtext: string | null;
  /** `site.images.HERO_BACKGROUND[0]`, if the CRM has one configured. */
  heroImageUrl?: string;
  /** The SAME `SiteStatsSummary` `StatsBar` renders, further down the page — one source, never two. */
  stats: SiteStatsSummary;
}

/**
 * "Redux" redesign (brief §3, 2026-11-14) default headline — replaces the
 * old fallback ("Not All Those Who Wander Are Lost") with the reference's
 * own copy. A real CRM headline (`headline` prop) still wins when the Owner
 * has set one — this is only what renders before that ever happens.
 */
const DEFAULT_HEADLINE = 'Journeys That Stay Forever.';

/**
 * Brief §A4 (2026-11-14): the Owner asked for this line FIXED, not CRM-
 * sourced — reversing the earlier CRM-migration decision that let
 * `site.settings.heroSubtext` override it. This prompt explicitly wins over
 * that earlier choice ("where this prompt and that file differ, this
 * prompt wins"), so the `subtext` prop is accepted (callers still pass it)
 * but intentionally never read below.
 */
const DEFAULT_SUBTEXT =
  'From sacred pilgrimages to breathtaking getaways, we create experiences that touch your soul and memories that last a lifetime.';

interface StatCard {
  key: string;
  label: string;
  value: string;
}

/**
 * Splits a headline into exactly 2 masked-reveal lines, the LAST word of
 * the LAST line always the red-italic accent (brief §A3, 2026-11-14) — this
 * now applies to a real CRM headline too, not only the fallback copy,
 * reversing the earlier "never impose this on Owner-typed text" decision
 * now that the brief asks for it explicitly on every headline.
 *
 * An explicit newline in the CRM text is honoured as the line break; with
 * none, the words split in half (`ceil(n/2)` on line 1, brief's own rule).
 * A single-word headline still gets 2 lines (an empty first line) rather
 * than crashing on "nothing left to accent on its own line" — not a case
 * the CRM can currently produce (every seeded headline is multi-word), but
 * cheap to not crash on.
 */
function headlineLines(headline: string | null): { text: string; italicTail?: string }[] {
  // New brief, Part 2 (2026-11-14): "add a safe default if the value is
  // shorter than 2 words" — a real-but-too-short CRM value (the Owner
  // testing with "test", say) degrades to the SAME default as `null`
  // rather than attempting a degenerate 1-word split.
  const trimmed = headline?.trim() ?? '';
  const hasEnoughWords = trimmed.split(/\s+/).filter(Boolean).length >= 2;
  const source = hasEnoughWords ? trimmed : DEFAULT_HEADLINE;
  const explicitLines = source.split('\n').filter((line) => line.trim().length > 0);

  const [line1Words, line2Words] =
    explicitLines.length >= 2
      ? [explicitLines[0].trim().split(/\s+/), explicitLines.slice(1).join(' ').trim().split(/\s+/)]
      : splitWordsInHalf(source.trim().split(/\s+/));

  const lastWordIndex = line2Words.length > 0 ? line2Words.length - 1 : -1;
  // Trailing space on line 1 so the accessible/text-content join across the
  // two separately-wrapped block lines reads "...CRM Headline", not
  // "...CRMHeadline" — the visual line break comes from `MaskedLine`'s own
  // `block` wrapper regardless, so this space is never visibly rendered.
  const line1 = line1Words.length > 0 ? `${line1Words.join(' ')} ` : '';
  const line2Lead = lastWordIndex >= 0 ? line2Words.slice(0, lastWordIndex).join(' ') : '';
  const line2Tail = lastWordIndex >= 0 ? line2Words[lastWordIndex] : '';

  return [
    { text: line1 },
    { text: line2Lead.length > 0 ? `${line2Lead} ` : '', italicTail: line2Tail },
  ];
}

/** `ceil(n/2)` words on line 1, the rest on line 2 (brief §A3's own split rule). */
function splitWordsInHalf(words: string[]): [string[], string[]] {
  const splitAt = Math.ceil(words.length / 2);
  return [words.slice(0, splitAt), words.slice(splitAt)];
}

function MaskedLine({
  line,
  delay,
  className,
  tail,
}: {
  line: { text: string; italicTail?: string };
  delay: number;
  className?: string;
  /** Replaces the plain italic tail (line 2's rotating word). */
  tail?: ReactNode;
}) {
  return (
    <span className={`block overflow-hidden pb-1 ${className ?? ''}`}>
      <motion.span
        className="block"
        initial={{ y: '112%' }}
        animate={{ y: 0 }}
        transition={{ duration: 1, delay, ease: EASE }}
      >
        {line.text}
        {tail ?? (line.italicTail && <em className="italic text-redux-crimson">{line.italicTail}</em>)}
      </motion.span>
    </span>
  );
}

/**
 * Round 4 (2026-11-18), Part 2 — the words line 2's last word rotates
 * through. Fixed in code for now; the FIRST word always comes from the
 * headline itself (CRM `heroHeadline`, or the default), so the CRM still
 * controls line 1 and the word every visitor sees first.
 */
const ROTATING_WORDS = ['Forever', 'Timeless', 'Unforgettable'] as const;
/** How long each word stays (ms). */
const WORD_HOLD_MS = 2500;
/** Line 2's mask reveal ends at 0.45s delay + 1s duration — rotation starts only after that. */
const ROTATION_START_MS = 1500;

/** "Forever." -> { word: "Forever", punctuation: "." }; a headline with no closing mark still gets the full stop. */
function splitTail(tail: string): { firstWord: string; punctuation: string } {
  const match = /^(.*?)([.!?…]*)$/.exec(tail);
  return { firstWord: match?.[1] || tail, punctuation: match?.[2] || '.' };
}

/**
 * The rotating last word. No layout shift: every word is laid out invisibly in
 * the same grid cell, so the box is always as wide as the longest one
 * ("Unforgettable.") and line 2 / the text below never move. The visible word
 * slides up out of an overflow-hidden mask while the next slides up from below.
 *
 * Accessibility: assistive tech reads ONE stable sentence — the first word, in
 * a visually hidden span — and the animated part is `aria-hidden`. The server
 * HTML shows the first word; with reduced motion it never changes.
 */
function RotatingWord({ firstWord, punctuation }: { firstWord: string; punctuation: string }) {
  const words = useMemo(
    () => [firstWord, ...ROTATING_WORDS.filter((word) => word.toLowerCase() !== firstWord.toLowerCase())],
    [firstWord]
  );
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    // Also asked directly: framer-motion caches its own reading of the setting.
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || prefersReduced || words.length < 2) return;
    let interval: number | undefined;
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => setIndex((current) => (current + 1) % words.length), WORD_HOLD_MS);
    }, ROTATION_START_MS);
    return () => {
      window.clearTimeout(start);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [reduceMotion, words.length]);

  const shown = reduceMotion ? 0 : index;

  return (
    <>
      <span className="sr-only">{`${firstWord}${punctuation}`}</span>
      <span
        aria-hidden="true"
        data-testid="hero-rotating-word"
        // The extra block padding keeps italic overhang and the "g" descender
        // inside the mask; the negative margins give that space back.
        className="relative -mb-[0.14em] -mr-[0.1em] inline-grid overflow-hidden pb-[0.14em] pr-[0.1em] align-bottom"
      >
        {words.map((word) => (
          <em key={word} className="invisible col-start-1 row-start-1 italic">
            {word}
            {punctuation}
          </em>
        ))}
        <AnimatePresence initial={false}>
          <motion.em
            key={words[shown]}
            className="col-start-1 row-start-1 italic text-redux-crimson"
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            {words[shown]}
            {punctuation}
          </motion.em>
        </AnimatePresence>
      </span>
    </>
  );
}

/**
 * Brief §A1 (2026-11-14): the Owner's real CRM `hero` image slot is empty
 * right now (confirmed — `getSite()` returns `images.HERO_BACKGROUND: []`
 * until the Owner uploads one), so `heroImageUrl` arrives `undefined` and
 * this fell through to `PhotoPlaceholder`'s grey placeholder box instead of
 * a photo. This is the Owner's own confirmed file, already on the trusted
 * media host (`FALLBACK_MEDIA_HOST` in `src/lib/media-host.ts`) — used only
 * when the CRM slot is empty or its URL fails `safeMediaUrl()`; a real CRM
 * upload still wins the moment one exists.
 */
const FALLBACK_HERO_IMAGE_URL = 'https://media.gurujitravelyatra.com/site-images/51507ac4-baf9-4d38-9e0a-c4bdda789679.webp';

/**
 * New brief, Part 2 (2026-11-14): "no ImagePlaceholder in the hero ever" —
 * a dedicated plain `<img>`, not `PhotoPlaceholder` (which is built to show
 * a grey box + a text label, "Himalayas", for every OTHER tour/place/site
 * slot that genuinely can have no photo yet). The hero always has SOME
 * image to show — the CRM's, or `FALLBACK_HERO_IMAGE_URL` — so there is no
 * state here that should ever fall through to a labelled placeholder box.
 *
 * `safeMediaUrl` still gates the CRM value (defence in depth, same as
 * everywhere else a CRM-returned URL reaches an `<img>`), and `onError`
 * catches a URL that passed that check but still fails to actually load
 * (a deleted asset, a transient CDN error) — both cases fall to the SAME
 * confirmed fallback file, already on the trusted media host, never to a
 * broken-image icon or placeholder text.
 */
function HeroImage({ heroImageUrl }: { heroImageUrl: string | undefined }) {
  const [loadFailed, setLoadFailed] = useState(false);
  const safeUrl = safeMediaUrl(heroImageUrl);
  const src = !loadFailed && safeUrl ? safeUrl : FALLBACK_HERO_IMAGE_URL;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cloudinaryDisplayUrl(src, 1920)}
      alt="Himalayan landscape — Guruji Travel Yatra"
      loading="eager"
      decoding="async"
      className="absolute inset-0 h-[115%] w-full object-cover"
      onError={() => setLoadFailed(true)}
    />
  );
}

export function Hero({ headline, heroImageUrl, stats }: HeroProps) {
  const { scrollY } = useScroll();
  const parallaxY = useTransform(scrollY, [0, 900], [0, 110]);
  const statsRef = useRef<HTMLDivElement>(null);
  const statsInView = useCountUpTrigger(statsRef);

  const cards: StatCard[] = [
    { key: 'happyTravellers', label: 'Happy Travellers', value: stats.happyTravellers ?? '' },
    { key: 'destinations', label: 'Destinations', value: stats.destinations ?? '' },
    { key: 'yearsExperience', label: 'Years of Experience', value: stats.yearsExperience ?? '' },
  ].filter((card) => card.value !== '');

  const lines = headlineLines(headline);

  return (
    <section
      data-testid="section-2-hero"
      className="relative isolate flex min-h-screen flex-col justify-end overflow-hidden bg-stone-950"
    >
      <motion.div style={{ y: parallaxY }} className="absolute inset-0 -z-10">
        <HeroImage heroImageUrl={heroImageUrl} />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-stone-950/70 via-stone-950/30 to-stone-950/80"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-stone-950/55 via-transparent to-transparent" />
      </motion.div>

      {/*
        Round 3 (2026-11-17), Part 5: the decorative outline word is now
        Hindi — "यात्रा" — in a Devanagari serif (Playfair Display has no
        Hindi glyphs; see `layout.tsx`). Same stroke colour and opacity as
        the Latin "YATRA" it replaces.

        It used to sit at `-top-6` with `leading-none`, which pushed its top
        under the floating header and off the section. It now starts below
        the header, and Devanagari needs real room above (the top line and
        vowel signs) and below (conjunct tails) the Latin cap-height box —
        hence the taller line-height — so nothing is clipped. Shown at every
        width now (was desktop-only), sized with `clamp()`. Still purely
        decorative: `aria-hidden`, absolutely positioned (no layout shift),
        behind the hero text.

        The outline is drawn by an SVG filter rather than `-webkit-text-stroke`:
        Devanagari letters are built from overlapping shapes joined by the
        top line, and a text stroke outlines every one of those shapes
        separately, leaving stray lines INSIDE the word. The filter outlines
        the merged silhouette instead - one clean 2px line, same red at the
        same 22% opacity. If a browser ignores the filter the word simply
        shows as a faint solid fill.
      */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <filter id="hero-word-outline">
          <feComponentTransfer in="SourceAlpha" result="solid">
            <feFuncA type="linear" slope="8" />
          </feComponentTransfer>
          <feMorphology in="solid" operator="dilate" radius="1" result="outer" />
          <feMorphology in="solid" operator="erode" radius="1" result="inner" />
          <feComposite in="outer" in2="inner" operator="out" result="ring" />
          <feFlood floodColor="rgb(220,38,38)" floodOpacity="0.22" result="ink" />
          <feComposite in="ink" in2="ring" operator="in" />
        </filter>
      </svg>
      <p
        aria-hidden="true"
        lang="hi"
        data-testid="hero-background-word"
        className="pointer-events-none absolute right-4 top-[4.75rem] select-none font-[family-name:var(--font-noto-serif-devanagari)] text-[clamp(4rem,14vw,16.5rem)] font-bold leading-[1.6] text-[rgba(220,38,38,0.22)] [filter:url(#hero-word-outline)] sm:right-6 sm:top-20 lg:right-10"
      >
        यात्रा
      </p>

      <div className="relative mx-auto w-full max-w-[1320px] px-4 pb-24 pt-44 sm:px-10 sm:pb-28">
        <motion.span
          initial={{ width: 0 }}
          animate={{ width: 44 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="mb-6 block h-[3px] bg-redux-crimson"
        />
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-bold uppercase tracking-[0.3em] text-white sm:text-sm"
        >
          Sacred Yatras
          <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rotate-45 bg-redux-crimson" />
          Group Tours
          <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rotate-45 bg-redux-crimson" />
          Custom Trips
        </motion.p>
        <h1 className="font-redux-display text-[clamp(3.25rem,8vw,7.25rem)] font-medium leading-[1.04] tracking-tight text-white">
          <MaskedLine line={lines[0]} delay={0.3} />
          {/*
            Round 4, Part 2: line 2 ends in the rotating word. Below 640px the
            line is scaled down just enough for "Stay Unforgettable." to fit on
            one line; from 640px up it keeps the headline's size.
          */}
          <MaskedLine
            line={lines[1]}
            delay={0.45}
            // Measured: "Stay Unforgettable." needs 11.5vw of type to fill the
            // 375px content box, so 11vw leaves a small margin (41px at 375 vs
            // the headline's 52px). `1em` = the h1's own size, never larger.
            className="max-sm:text-[min(1em,11vw)]"
            tail={lines[1].italicTail ? <RotatingWord {...splitTail(lines[1].italicTail)} /> : undefined}
          />
        </h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.65, ease: EASE }}
          className="mt-6 max-w-xl font-redux-sans text-base leading-relaxed text-white/80 sm:text-lg"
        >
          {DEFAULT_SUBTEXT}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.8, ease: EASE }}
        >
          <HeroCtas />
        </motion.div>

        {cards.length > 0 && (
          <motion.div
            ref={statsRef}
            // `opacity` deliberately left out of this animation (`y` only):
            // framer-motion's mount animation never actually runs in jsdom
            // (no real rAF), so the component stays frozen at its `initial`
            // values whenever a unit test renders it — an `opacity: 0`
            // `initial` would therefore make this content permanently
            // invisible to `toBeVisible()` assertions (see
            // stats-single-source.test.tsx's placeholder-marker check),
            // not just briefly hidden until the animation runs.
            initial={{ y: 24 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, delay: 0.9, ease: EASE }}
            data-testid="hero-stats"
            role="group"
            aria-label="Guruji Travel Yatra in numbers"
            aria-describedby={stats.showFiguresNote ? PLACEHOLDER_NOTE_ID : undefined}
            // Brief §A6 (2026-11-14): full content width, not a narrow `max-w-xl`
            // box — the width ceiling now comes only from the section's own
            // `max-w-[1320px]` container above.
            className="mt-14 grid grid-cols-3 divide-x divide-white/15 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl"
          >
            {cards.map((card, index) => (
              <div key={card.key} className="min-w-0 px-2.5 py-5 sm:px-8 sm:py-6">
                {/* Round 10: clamp() so "10,000+" fits its third of the box down to 320px; number and "+" never wrap apart. */}
                <p className="whitespace-nowrap font-redux-display text-[clamp(1.125rem,5.2vw,1.875rem)] font-semibold leading-none tabular-nums text-white sm:text-4xl">
                  {/*
                    Brief §A6 (2026-11-14): counts up 0 -> value on scroll into
                    view (stagger 0/0.12/0.24s), settling back on the EXACT
                    CRM string — see `CountUpStat`'s own header for why this
                    is now safe to do without breaking the "rendered
                    verbatim" contract the earlier round deliberately upheld.
                  */}
                  <CountUpStat value={card.value} stagger={index * 0.12} start={statsInView} suffixClassName="text-redux-crimson" />
                  {stats.showFiguresNote && (
                    <span
                      aria-hidden="true"
                      data-testid={`hero-stat-placeholder-${card.key}`}
                      className="align-super text-base text-white/60"
                    >
                      *
                    </span>
                  )}
                </p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.22em] text-white/70 sm:text-[11px]">
                  {card.label}
                </p>
              </div>
            ))}
          </motion.div>
        )}
        {stats.showFiguresNote && cards.length > 0 && (
          <p
            id={PLACEHOLDER_NOTE_ID}
            data-testid="hero-stats-placeholder-note"
            className="mt-3 max-w-xl text-xs text-white/60"
          >
            *Figures pending confirmation
          </p>
        )}
      </div>

      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 text-white/80"
      >
        <ChevronDown size={20} />
      </motion.div>
    </section>
  );
}
