import { Profiler, type ProfilerOnRenderCallback, type ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';

import type { CrmTourCard } from '@/server/crm/types';
import { PackagesSections } from '@/components/tour-packages/PackagesSections';

import { DestinationsRail } from '../InternationalDestinationsRail';
import { PopularDestinationsSection } from '../PopularDestinationsSection';

/**
 * Release-blocker report (2026-11-25): "/tour-packages freezes the main
 * thread". Not reproduced (headless and real Chrome, 1536px at 100% and 125%,
 * dev and production), but this pins the property that would cause it: the
 * tour rails render a BOUNDED number of times. A measure / resize / scroll
 * handler that set state on every call, or an effect that re-ran on every
 * render, would make these counts grow with each event instead of staying put.
 */

jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: jest.fn(), openBrochure: jest.fn(), close: jest.fn() }),
}));

function tour(slug: string, category: CrmTourCard['category']): CrmTourCard {
  return {
    slug,
    name: `Test tour ${slug}`,
    category,
    shortDescription: 'A description.',
    coverImageUrl: 'https://media.gurujitravelyatra.com/tour-images/abc.jpg',
    price: { amount: 10000, currency: 'INR' },
    durationDays: 6,
    durationNights: 5,
    departureCity: null,
    primaryPlace: null,
    nextDeparture: null,
    hasBrochure: true,
  };
}

const DOMESTIC = ['one', 'two', 'three', 'four', 'five'].map((slug) => tour(slug, 'Spiritual'));
const INTERNATIONAL = [tour('intl', 'International')];

/** jsdom has no layout: make every rail overflow, like 5 cards in a 1536px window. */
let restoreLayout: () => void;
beforeEach(() => {
  const scrollWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollWidth');
  const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
  Object.defineProperty(Element.prototype, 'scrollWidth', { configurable: true, get: () => 2000 });
  Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get: () => 1400 });
  restoreLayout = () => {
    if (scrollWidth) Object.defineProperty(Element.prototype, 'scrollWidth', scrollWidth);
    if (clientWidth) Object.defineProperty(Element.prototype, 'clientWidth', clientWidth);
  };
});
afterEach(() => restoreLayout());

function renderCounted(ui: ReactNode) {
  const counts = { commits: 0 };
  const onRender: ProfilerOnRenderCallback = () => {
    counts.commits += 1;
  };
  render(<Profiler id="rails" onRender={onRender}>{ui}</Profiler>);
  return counts;
}

/** 30 resizes and 30 scrolls per rail that leave the geometry unchanged. */
function churn(railTestIds: string[]) {
  act(() => {
    for (let i = 0; i < 30; i += 1) window.dispatchEvent(new Event('resize'));
    for (const id of railTestIds) for (let i = 0; i < 30; i += 1) fireEvent.scroll(screen.getByTestId(id));
  });
}

/**
 * 60+ events that change nothing: at most ONE extra commit (React may render a
 * component once more after a same-value setState before it bails out), and
 * a second burst adds none. A loop would grow with every event.
 */
function expectSettles(counts: { commits: number }, afterMount: number, railTestIds: string[]) {
  churn(railTestIds);
  const afterFirstBurst = counts.commits;
  expect(afterFirstBurst).toBeLessThanOrEqual(afterMount + 1);
  churn(railTestIds);
  expect(counts.commits).toBe(afterFirstBurst);
}

/** Mount, plus at most one re-render per rail once it measures that it overflows. */
const MAX_MOUNT_COMMITS = 3;

describe('tour rails render a bounded number of times', () => {
  it('/tour-packages: both rails with 6 tours settle, and unchanged resizes and scrolls cause no re-render', () => {
    const counts = renderCounted(
      <PackagesSections indiaTours={DOMESTIC} internationalTours={INTERNATIONAL} finder={null} activeFilters={[]} customizeHref="/customize-tours" />
    );
    expect(screen.getAllByRole('link', { name: /Test tour/ }).length).toBeGreaterThanOrEqual(6);
    const afterMount = counts.commits;
    expect(afterMount).toBeLessThanOrEqual(MAX_MOUNT_COMMITS);

    expectSettles(counts, afterMount, ['packages-india-rail', 'packages-international-rail']);
  });

  it('home: Explore India and Explore International settle the same way', () => {
    const counts = renderCounted(
      <>
        <PopularDestinationsSection tours={DOMESTIC} />
        <DestinationsRail tours={INTERNATIONAL} />
      </>
    );
    const afterMount = counts.commits;
    expect(afterMount).toBeLessThanOrEqual(MAX_MOUNT_COMMITS);

    expectSettles(counts, afterMount, ['popular-destinations-grid']);
  });

  it('a scroll that really moves the rail re-renders once (the arrows update), not once per event', async () => {
    const counts = renderCounted(
      <PackagesSections indiaTours={DOMESTIC} internationalTours={null} finder={null} activeFilters={[]} customizeHref="/customize-tours" />
    );
    const rail = screen.getByTestId('packages-india-rail');
    const afterMount = counts.commits;

    act(() => {
      rail.scrollLeft = 300;
      for (let i = 0; i < 30; i += 1) fireEvent.scroll(rail);
    });
    // Round 9: scroll events are measured at most once per animation frame.
    expect(counts.commits).toBe(afterMount);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(counts.commits).toBe(afterMount + 1);
  });
});
