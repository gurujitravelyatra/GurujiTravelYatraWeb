import type { CrmItineraryDay, CrmPricingOption, CrmTourDetail, CrmTourRouteStop } from '@/server/crm/types';
import { isSafeMediaUrl } from '@/lib/cloudinary-url';

/**
 * Round 7 (2026-12-04): what the redesigned tour detail page reads from the
 * CRM tour, worked out once here so the page and its tests agree. Nothing in
 * here invents data: a slot with no CRM field behind it is simply absent.
 */

export interface TourPhoto {
  url: string;
  alt: string;
}

/** Cover first, then the gallery; unsafe or repeated URLs dropped. Alt text is "<tour name> photo N". */
export function tourPhotos(tour: Pick<CrmTourDetail, 'name' | 'coverImageUrl' | 'gallery'>): TourPhoto[] {
  const urls: string[] = [];
  for (const url of [tour.coverImageUrl, ...tour.gallery.map((image) => image.url)]) {
    if (url && isSafeMediaUrl(url) && !urls.includes(url)) urls.push(url);
  }
  return urls.map((url, index) => ({ url, alt: `${tour.name} photo ${index + 1}` }));
}

/** The tour name split for the heading: everything but the last word, and the last word (red italic). */
export function splitTourName(name: string): { lead: string; accent: string } {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return { lead: '', accent: words[0] ?? '' };
  return { lead: words.slice(0, -1).join(' '), accent: words[words.length - 1] };
}

/**
 * The route strip's stops come ONLY from the CRM's `route` field, in its
 * order (never from places, the departure city or itinerary text). Blank
 * stops are dropped; an empty route is `[]` and the strip hides (Round 10).
 */
export function routeStops(route: readonly CrmTourRouteStop[]): CrmTourRouteStop[] {
  return route.map((stop) => ({ place: stop.place.trim(), nights: stop.nights })).filter((stop) => stop.place);
}

/** Round 10: "GANDHINAGAR" / "sri nagar" → "Gandhinagar" / "Sri Nagar" for display only (the stored text is unchanged). */
export function titleCasePlace(place: string): string {
  return place
    .trim()
    .toLowerCase()
    .replace(/(^|[\s\-/(])(\p{L})/gu, (_match, before: string, letter: string) => before + letter.toUpperCase());
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Round 10: the first itinerary day whose title names the place (whole words, any case), or `null`. */
export function firstDayForPlace(days: readonly Pick<CrmItineraryDay, 'day' | 'title'>[], place: string): number | null {
  const name = place.trim();
  if (!name) return null;
  const pattern = new RegExp(`(^|[^\\p{L}])${escapeRegExp(name)}($|[^\\p{L}])`, 'iu');
  return days.find((day) => pattern.test(day.title))?.day ?? null;
}

/** "Shimla 2N · Kasol 1N · Manali 2N": the route stops that have nights, in order; `''` when none do. */
export function routeNightsLine(route: readonly CrmTourRouteStop[]): string {
  return route
    .filter((stop) => stop.place.trim() && stop.nights !== null && stop.nights > 0)
    .map((stop) => `${stop.place.trim()} ${stop.nights}N`)
    .join(' · ');
}

/** "10 Days / 9 Nights" (the price card's form of the CRM duration). */
export function durationWithSlash(days: number, nights: number): string {
  return `${days} ${days === 1 ? 'Day' : 'Days'} / ${nights} ${nights === 1 ? 'Night' : 'Nights'}`;
}

export interface DayMeals {
  /** "Breakfast & Dinner", or "No meals". */
  text: string;
  hasMeals: boolean;
  /** `field`: the day's own `meals`; `fallback`: a "Meals :" line found in its text. */
  source: 'field' | 'fallback';
}

export interface DayCardContent {
  /** The day's text, without the "Meals :" line when that line became the meals chip. */
  detail: string;
  /** "Gandhinagar → Chandigarh · Train", or `null` without both `from` and `to`. */
  leg: string | null;
  meals: DayMeals | null;
}

const NO_MEALS = /^(no|none|nil|n\/a|no meals?)$/i;
const MEALS_LINE = /^\s*meals?\s*:\s*(.*)$/i;

function mealsFrom(value: string, source: DayMeals['source']): DayMeals | null {
  const text = value.trim().replace(/[.\s]+$/, '');
  if (!text) return null;
  const hasMeals = !NO_MEALS.test(text);
  return { text: hasMeals ? text : 'No meals', hasMeals, source };
}

/**
 * Round 8: what a day card shows. Meals come from the day's `meals` field;
 * without one, a line of its text starting "Meals :" (e.g. "Meals :
 * Breakfast & Dinner.") becomes the chip and leaves the paragraph.
 */
export function dayCardContent(day: CrmItineraryDay): DayCardContent {
  const from = day.from?.trim() ?? '';
  const to = day.to?.trim() ?? '';
  const mode = day.mode?.trim() ?? '';
  const leg = from && to ? `${from} → ${to}${mode ? ` · ${mode}` : ''}` : null;

  const fieldMeals = mealsFrom(day.meals ?? '', 'field');
  if (fieldMeals) return { detail: day.detail, leg, meals: fieldMeals };

  const lines = day.detail.split('\n');
  const index = lines.findIndex((line) => MEALS_LINE.test(line));
  const fallback = index >= 0 ? mealsFrom(lines[index].replace(MEALS_LINE, '$1'), 'fallback') : null;
  if (!fallback) return { detail: day.detail, leg, meals: null };
  const detail = [...lines.slice(0, index), ...lines.slice(index + 1)].join('\n').trim();
  return { detail, leg, meals: fallback };
}

export interface FareTier {
  id: string;
  /** The tier name without its "( 6 to 10 years child )" part. */
  name: string;
  kind: 'adult' | 'child';
  /** e.g. "6 to 10 years child", only for child tiers that say so. */
  ageNote: string | null;
  ageMin: number | null;
  ageMax: number | null;
  /** The CRM's own note (e.g. "per person - 3 Sharing in room"), when it adds something. */
  note: string;
  amount: number;
}

const CHILD_WORD = /\b(child|children|kid|kids)\b/i;
const AGE_RANGE = /(\d{1,2})\s*(?:to|-|–|—)\s*(\d{1,2})\s*(?:yrs?|years?)/i;
const PARENTHESIS = /\(([^)]*)\)/;

/** Lower-case, single-spaced, so "Sleeper Non Ac Train" and "Sleeper Non AC Train" are the same class. */
export function fareClassKey(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * The CRM's pricing tiers as fare cards. The CRM has no adult/child field:
 * a tier is a child tier when its label or note says "child", and its age
 * range is read from text like "( 6 to 10 years child )". Tiers without a
 * price are left out (they cannot be shown as a fare or added up).
 */
export function fareTiers(options: CrmPricingOption[]): FareTier[] {
  return options.flatMap((option, index) => {
    if (!option.price || !(option.price.amount > 0)) return [];
    const label = option.label.trim();
    const inside = label.match(PARENTHESIS)?.[1]?.trim() ?? '';
    const kind = CHILD_WORD.test(label) || CHILD_WORD.test(option.note) ? 'child' : 'adult';
    const ages = (inside.match(AGE_RANGE) ?? label.match(AGE_RANGE) ?? option.note.match(AGE_RANGE)) as RegExpMatchArray | null;
    const name = (inside ? label.replace(PARENTHESIS, '') : label).replace(/\s+/g, ' ').trim() || label;
    const note = option.note.trim();
    return [
      {
        id: `${index}-${fareClassKey(name)}`,
        name,
        kind,
        ageNote: kind === 'child' ? inside || (ages ? `${ages[1]} to ${ages[2]} years` : null) : null,
        ageMin: ages ? Number(ages[1]) : null,
        ageMax: ages ? Number(ages[2]) : null,
        // "per person" alone repeats the card's own "per person" line.
        note: /^per person$/i.test(note) ? '' : note,
        amount: option.price.amount,
      } satisfies FareTier,
    ];
  });
}

export interface FareClass {
  key: string;
  name: string;
  adult: number;
  child: number | null;
}

/** The calculator's class switch: one entry per adult tier, with the matching child price when the CRM has one. */
export function fareClasses(tiers: FareTier[]): FareClass[] {
  const adults = tiers.filter((tier) => tier.kind === 'adult');
  return adults.map((tier) => ({
    key: tier.id,
    name: tier.name,
    adult: tier.amount,
    child: tiers.find((other) => other.kind === 'child' && fareClassKey(other.name) === fareClassKey(tier.name))?.amount ?? null,
  }));
}

/** The child age range the CRM's child tiers state, when they all agree. */
export function childAgeRange(tiers: FareTier[]): { min: number; max: number } | null {
  const ranges = tiers.filter((tier) => tier.kind === 'child' && tier.ageMin !== null && tier.ageMax !== null);
  if (ranges.length === 0) return null;
  const [first] = ranges;
  return ranges.every((tier) => tier.ageMin === first.ageMin && tier.ageMax === first.ageMax) ? { min: first.ageMin!, max: first.ageMax! } : null;
}
