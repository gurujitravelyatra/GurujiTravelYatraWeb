import type { CrmCategory, CrmDeparturesTourCard, CrmMoney, CrmTourDeparture } from '@/server/crm/types';

/**
 * Round 10, section 2: everything the departures sections read from
 * `GET /public/departures` and a tour's own `departures`, worked out once so
 * the home section, /departures and the tour page agree.
 *
 * Dates are the CRM's `YYYY-MM-DD` strings, compared as strings, with "today"
 * taken in India time (the business runs on IST, and a server in UTC would
 * otherwise show yesterday's departures until 05:30).
 */

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const IST_OFFSET_MS = 330 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** "Few seats left" shows at this many seats or fewer (and more than zero). */
export const FEW_SEATS_THRESHOLD = 5;

/** Today's date in India, `YYYY-MM-DD`. */
export function todayInIndia(now: number = Date.now()): string {
  return new Date(now + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** True for a well-formed date that is today or later. */
export function isUpcoming(date: string, today: string): boolean {
  const match = ISO_DATE.exec(date);
  return match !== null && match[0] >= today;
}

/** `2026-12` → `Dec 2026`; anything else as given. */
export function monthLabel(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  const name = match ? SHORT_MONTHS[Number(match[2]) - 1] : undefined;
  return match && name ? `${name} ${match[1]}` : month;
}

export interface DateParts {
  day: string;
  weekday: string;
  month: string;
  year: string;
}

/** `2026-12-17` → `{ day: '17', weekday: 'Thu', month: 'Dec', year: '2026' }` (calendar maths in UTC, so no time zone can shift it). */
export function dateParts(date: string): DateParts | null {
  const match = ISO_DATE.exec(date);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const month3 = SHORT_MONTHS[month - 1];
  if (!month3) return null;
  return { day: String(day), weekday: SHORT_WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()], month: month3, year: String(year) };
}

/** "Thu, 17 Dec 2026". */
export function longDate(date: string): string {
  const parts = dateParts(date);
  return parts ? `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}` : date;
}

/** "7N / 8D". */
export function nightsDays(nights: number, days: number): string {
  return `${nights}N / ${days}D`;
}

export type SeatStatus = 'sold-out' | 'few' | null;

/** Seats ≤ 0 is sold out; 1–5 is "few seats left"; unknown or more is nothing. */
export function seatStatus(seatsLeft: number | null, soldOut = false): SeatStatus {
  if (soldOut || (seatsLeft !== null && seatsLeft <= 0)) return 'sold-out';
  if (seatsLeft !== null && seatsLeft <= FEW_SEATS_THRESHOLD) return 'few';
  return null;
}

/**
 * Seats for one row of the departures feed. The feed repeats the tour card,
 * whose `nextDeparture` is that row's own date; for any other date the seats
 * are unknown (`null`, no pill) rather than borrowed from another date.
 */
export function feedSeatsLeft(departure: Pick<CrmDeparturesTourCard, 'departureDate' | 'nextDeparture'>): number | null {
  return departure.nextDeparture && departure.nextDeparture.date === departure.departureDate ? departure.nextDeparture.seatsLeft : null;
}

export interface UpcomingDeparture {
  key: string;
  slug: string;
  name: string;
  category: CrmCategory;
  coverImageUrl: string;
  coverImageAlt: string;
  primaryPlace: string | null;
  price: CrmMoney | null;
  durationDays: number;
  durationNights: number;
  date: string;
  month: string;
  note: string;
  status: SeatStatus;
}

/** The feed without past dates, in date order, one entry per tour and date. */
export function upcomingFromFeed(departures: readonly CrmDeparturesTourCard[], today: string): UpcomingDeparture[] {
  const seen = new Set<string>();
  const result: UpcomingDeparture[] = [];
  for (const departure of departures) {
    if (!isUpcoming(departure.departureDate, today)) continue;
    const date = departure.departureDate.slice(0, 10);
    const key = `${departure.slug}-${date}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      key,
      slug: departure.slug,
      name: departure.name,
      category: departure.category,
      coverImageUrl: departure.coverImageUrl,
      coverImageAlt: departure.primaryPlace ? `${departure.name} — ${departure.primaryPlace.name}` : departure.name,
      primaryPlace: departure.primaryPlace?.name ?? null,
      price: departure.price,
      durationDays: departure.durationDays,
      durationNights: departure.durationNights,
      date,
      month: date.slice(0, 7),
      note: (departure.note ?? '').trim(),
      status: seatStatus(feedSeatsLeft(departure)),
    });
  }
  return result.sort((a, b) => (a.date === b.date ? a.name.localeCompare(b.name) : a.date < b.date ? -1 : 1));
}

export interface DepartureMonth {
  month: string;
  label: string;
  departures: UpcomingDeparture[];
}

/**
 * Months in the CRM's `months` order (any month a departure has but `months`
 * lacks is added in date order), past months dropped. Months with no
 * upcoming departure are kept only when `keepEmpty` is set (the home tabs
 * show every month the CRM lists; /departures shows only months with dates).
 */
export function groupByMonth(departures: readonly UpcomingDeparture[], months: readonly string[], today: string, keepEmpty = false): DepartureMonth[] {
  const current = today.slice(0, 7);
  const order = [...months.filter((month) => /^\d{4}-\d{2}$/.test(month) && month >= current)];
  for (const departure of departures) if (!order.includes(departure.month)) order.push(departure.month);
  const unique = [...new Set(order)].sort();
  return unique
    .map((month) => ({ month, label: monthLabel(month), departures: departures.filter((departure) => departure.month === month) }))
    .filter((group) => keepEmpty || group.departures.length > 0);
}

export interface TourDepartureRow {
  date: string;
  returnDate: string | null;
  /** Only when it differs from the tour's own price. */
  price: CrmMoney | null;
  note: string;
  status: SeatStatus;
  seatsLeft: number;
}

/** A tour's own departures: upcoming only, in date order, with the price shown only when it differs from the tour price. */
export function tourDepartureRows(departures: readonly CrmTourDeparture[], tourPrice: CrmMoney | null, today: string): TourDepartureRow[] {
  return departures
    .filter((departure) => isUpcoming(departure.date, today))
    .map((departure) => ({
      date: departure.date.slice(0, 10),
      returnDate: departure.returnDate && ISO_DATE.test(departure.returnDate) ? departure.returnDate.slice(0, 10) : null,
      price:
        departure.price && (!tourPrice || departure.price.amount !== tourPrice.amount || departure.price.currency !== tourPrice.currency)
          ? departure.price
          : null,
      note: (departure.note ?? '').trim(),
      status: seatStatus(departure.seatsLeft, departure.soldOut),
      seatsLeft: departure.seatsLeft,
    }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
