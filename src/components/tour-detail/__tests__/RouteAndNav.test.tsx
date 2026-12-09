import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { routeStops } from '@/lib/tour-detail';

import { RouteStrip } from '../RouteStrip';
import { SCROLLSPY_LINE_PX, TourSectionNav } from '../TourSectionNav';

/** Round 8 — the route row (from the CRM `route` field only) and the sticky mini navbar (Round 7, Part C). */

const stop = (place: string, nights: number | null = null) => ({ place, nights });

describe('routeStops', () => {
  it('is the CRM route as sent, in its order, trimmed, without empty stops', () => {
    expect(routeStops([stop(' Ahmedabad '), stop(''), stop('Srinagar', 3), stop('Pahalgam', 2)])).toEqual([stop('Ahmedabad'), stop('Srinagar', 3), stop('Pahalgam', 2)]);
  });

  it('is empty with fewer than two stops (the strip hides)', () => {
    expect(routeStops([stop('Kasol', 1)])).toEqual([]);
    expect(routeStops([stop('Kasol'), stop('  ')])).toEqual([]);
    expect(routeStops([])).toEqual([]);
  });
});

describe('RouteStrip', () => {
  it('lists the stops with the first and last in red tint, chevrons between', () => {
    const { container } = render(<RouteStrip stops={[stop('Ahmedabad'), stop('Jammu', 1), stop('Srinagar', 3)]} />);
    expect(screen.getByTestId('tour-route')).toHaveClass('mt-8', 'flex', 'items-center', 'gap-3', 'border-t', 'border-gray-100', 'pt-6');
    const stops = within(screen.getByRole('list', { name: 'Route' })).getAllByRole('listitem');
    expect(stops.map((item) => item.textContent)).toEqual(['Ahmedabad', 'Jammu', 'Srinagar']);
    expect(within(stops[0]).getByText('Ahmedabad')).toHaveClass('bg-redux-crimson-tint', 'text-redux-crimson-dark');
    expect(within(stops[1]).getByText('Jammu')).not.toHaveClass('bg-redux-crimson-tint');
    expect(within(stops[2]).getByText('Srinagar')).toHaveClass('bg-redux-crimson-tint', 'text-redux-crimson-dark');
    expect(container.querySelectorAll('svg')).toHaveLength(2);
    expect(screen.getByRole('list', { name: 'Route' })).toHaveClass('overflow-x-auto', 'no-scrollbar');
  });

  it('renders nothing with fewer than two stops', () => {
    expect(render(<RouteStrip stops={[]} />).container).toBeEmptyDOMElement();
    expect(render(<RouteStrip stops={[stop('Kasol')]} />).container).toBeEmptyDOMElement();
  });
});

describe('TourSectionNav', () => {
  const SECTIONS = [
    { id: 'overview', label: 'Overview' },
    { id: 'itinerary', label: 'Itinerary' },
    { id: 'fares', label: 'Fares' },
  ];
  const tops: Record<string, number> = { overview: 400, itinerary: 900, fares: 1600 };

  beforeEach(() => {
    // Like a real frame: the callback runs after requestAnimationFrame has returned.
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      window.setTimeout(() => callback(0), 0);
      return 1;
    });
    jest.useFakeTimers();
    for (const id of Object.keys(tops)) {
      const element = document.createElement('section');
      element.id = id;
      element.getBoundingClientRect = () => ({ top: tops[id] }) as DOMRect;
      document.body.appendChild(element);
    }
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    for (const id of Object.keys(tops)) document.getElementById(id)?.remove();
  });

  it('links to each section in order', () => {
    render(<TourSectionNav sections={SECTIONS} />);
    const links = within(screen.getByRole('navigation', { name: 'On this page' })).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Overview', '#overview'],
      ['Itinerary', '#itinerary'],
      ['Fares', '#fares'],
    ]);
    expect(screen.getByTestId('tour-section-nav')).toHaveClass('sticky');
  });

  it('underlines the section being read as the page scrolls (scrollspy)', () => {
    render(<TourSectionNav sections={SECTIONS} />);
    expect(screen.queryByRole('link', { current: 'location' })).not.toBeInTheDocument();

    tops.overview = SCROLLSPY_LINE_PX - 10;
    act(() => {
      fireEvent.scroll(window);
      jest.runOnlyPendingTimers();
    });
    expect(screen.getByRole('link', { current: 'location' })).toHaveTextContent('Overview');

    tops.itinerary = 0;
    act(() => {
      fireEvent.scroll(window);
      jest.runOnlyPendingTimers();
    });
    expect(screen.getByRole('link', { current: 'location' })).toHaveTextContent('Itinerary');
    expect(screen.getByRole('link', { name: 'Itinerary' })).toHaveClass('border-redux-crimson', 'text-redux-crimson');
  });
});
