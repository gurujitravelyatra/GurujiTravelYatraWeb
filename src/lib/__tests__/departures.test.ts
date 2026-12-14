import type { CrmDeparturesTourCard } from '@/server/crm/types';
import {
  dateParts,
  feedSeatsLeft,
  groupByMonth,
  isUpcoming,
  monthLabel,
  nightsDays,
  seatStatus,
  todayInIndia,
  tourDepartureRows,
  upcomingFromFeed,
} from '@/lib/departures';

/** Round 10, section 2 — the departures data rules. */

const card = (slug: string, date: string, seatsLeft: number | null, extra: Partial<CrmDeparturesTourCard> = {}): CrmDeparturesTourCard => ({
  slug,
  name: `Tour ${slug}`,
  category: 'Adventure',
  shortDescription: '',
  coverImageUrl: '',
  price: { amount: 12500, currency: 'INR' },
  durationDays: 8,
  durationNights: 7,
  departureCity: null,
  primaryPlace: { name: 'Kasol', slug: 'kasol' },
  nextDeparture: seatsLeft === null ? null : { date, seatsLeft },
  hasBrochure: true,
  departureDate: date,
  note: '',
  ...extra,
});

describe('dates', () => {
  it('takes today in India time', () => {
    // 2026-12-14 20:00 UTC is already 15 Dec in India.
    expect(todayInIndia(Date.UTC(2026, 11, 14, 20, 0))).toBe('2026-12-15');
    expect(todayInIndia(Date.UTC(2026, 11, 14, 10, 0))).toBe('2026-12-14');
  });

  it('keeps today and later, drops the past and malformed dates', () => {
    expect(isUpcoming('2026-12-15', '2026-12-15')).toBe(true);
    expect(isUpcoming('2026-12-14', '2026-12-15')).toBe(false);
    expect(isUpcoming('soon', '2026-12-15')).toBe(false);
  });

  it('formats months, date parts and durations', () => {
    expect(monthLabel('2027-01')).toBe('Jan 2027');
    expect(dateParts('2026-12-17')).toEqual({ day: '17', weekday: 'Thu', month: 'Dec', year: '2026' });
    expect(nightsDays(7, 8)).toBe('7N / 8D');
  });
});

describe('seat status', () => {
  it('is sold out at 0 or below, few at 1-5, nothing above or unknown', () => {
    expect(seatStatus(0)).toBe('sold-out');
    expect(seatStatus(-2)).toBe('sold-out');
    expect(seatStatus(1)).toBe('few');
    expect(seatStatus(5)).toBe('few');
    expect(seatStatus(6)).toBeNull();
    expect(seatStatus(null)).toBeNull();
    expect(seatStatus(10, true)).toBe('sold-out');
  });

  it('reads seats from the feed row only when nextDeparture is that same date', () => {
    expect(feedSeatsLeft(card('a', '2026-12-17', 3))).toBe(3);
    expect(feedSeatsLeft({ departureDate: '2026-12-20', nextDeparture: { date: '2026-12-17', seatsLeft: 3 } })).toBeNull();
  });
});

describe('upcomingFromFeed / groupByMonth', () => {
  const feed = [
    card('b', '2027-01-07', 10),
    card('a', '2026-12-14', 4), // past
    card('a', '2026-12-17', 0, { note: '  Train 3AC  ' }),
    card('a', '2026-12-17', 0), // duplicate
    card('c', '2026-12-18', 2),
  ];

  it('drops past dates and duplicates, sorts by date, maps status and note', () => {
    const list = upcomingFromFeed(feed, '2026-12-15');
    expect(list.map((item) => item.key)).toEqual(['a-2026-12-17', 'c-2026-12-18', 'b-2027-01-07']);
    expect(list[0]).toMatchObject({ status: 'sold-out', note: 'Train 3AC', month: '2026-12', primaryPlace: 'Kasol' });
    expect(list[1].status).toBe('few');
    expect(list[2].status).toBeNull();
  });

  it('groups by the CRM months, past months dropped, empty months only when asked', () => {
    const list = upcomingFromFeed(feed, '2026-12-15');
    const months = ['2026-11', '2026-12', '2027-01', '2027-02'];
    expect(groupByMonth(list, months, '2026-12-15', true).map((month) => [month.label, month.departures.length])).toEqual([
      ['Dec 2026', 2],
      ['Jan 2027', 1],
      ['Feb 2027', 0],
    ]);
    expect(groupByMonth(list, months, '2026-12-15').map((month) => month.label)).toEqual(['Dec 2026', 'Jan 2027']);
  });
});

describe('tourDepartureRows', () => {
  it('keeps upcoming dates, shows the price only when it differs, and maps status', () => {
    const rows = tourDepartureRows(
      [
        { date: '2026-12-27', returnDate: null, price: { amount: 12500, currency: 'INR' }, seatsLeft: 8, soldOut: false, note: '' },
        { date: '2026-12-10', returnDate: null, price: null, seatsLeft: 3, soldOut: false, note: '' },
        { date: '2026-12-17', returnDate: '2026-12-24', price: { amount: 14000, currency: 'INR' }, seatsLeft: 0, soldOut: true, note: 'Flight' },
      ],
      { amount: 12500, currency: 'INR' },
      '2026-12-15'
    );
    expect(rows).toEqual([
      { date: '2026-12-17', returnDate: '2026-12-24', price: { amount: 14000, currency: 'INR' }, note: 'Flight', status: 'sold-out', seatsLeft: 0 },
      { date: '2026-12-27', returnDate: null, price: null, note: '', status: null, seatsLeft: 8 },
    ]);
  });
});
