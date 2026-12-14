import 'server-only';

import { getDepartures } from '@/server/crm/client';
import { groupByMonth, todayInIndia, upcomingFromFeed, type DepartureMonth, type UpcomingDeparture } from '@/lib/departures';

export interface LoadedDepartures {
  departures: UpcomingDeparture[];
  /** Every month the CRM lists from this month on (some may be empty). */
  months: DepartureMonth[];
}

/**
 * Round 10, section 2: the departures feed for the home section and
 * /departures, past dates removed. A CRM failure is logged and reads as "no
 * departures", so the sections hide instead of taking the page down.
 */
export async function loadUpcomingDepartures(now: number = Date.now()): Promise<LoadedDepartures> {
  try {
    const feed = await getDepartures();
    const today = todayInIndia(now);
    const departures = upcomingFromFeed(feed.departures, today);
    return { departures, months: departures.length > 0 ? groupByMonth(departures, feed.months, today, true) : [] };
  } catch (error) {
    console.error(`[departures] GET /public/departures failed; the departures sections are hidden: ${error instanceof Error ? error.message : String(error)}`);
    return { departures: [], months: [] };
  }
}
