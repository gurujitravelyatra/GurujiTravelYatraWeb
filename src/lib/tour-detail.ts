import type { CrmPricingOption, CrmTourDetail } from '@/server/crm/types';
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

/** Route stops: the departure city, then the tour's places, in the CRM's order. Fewer than two stops is no route. */
export function tourRoute(tour: Pick<CrmTourDetail, 'departureCity' | 'places'>): string[] {
  const stops: string[] = [];
  for (const name of [tour.departureCity, ...tour.places.map((place) => place.name)]) {
    const clean = name?.trim();
    if (clean && stops[stops.length - 1]?.toLowerCase() !== clean.toLowerCase()) stops.push(clean);
  }
  return stops.length >= 2 ? stops : [];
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
