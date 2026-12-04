import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { tourRoute } from '@/lib/tour-detail';

import { RouteStrip } from '../RouteStrip';
import { SCROLLSPY_LINE_PX, TourSectionNav } from '../TourSectionNav';

/** Round 7, Part C — the route row and the sticky mini navbar. */

describe('tourRoute', () => {
  it('is the departure city, then the places, in CRM order, without repeating a stop next to itself', () => {
    expect(tourRoute({ departureCity: null, places: [{ name: 'Kasol', slug: 'k' }, { name: 'Shimla', slug: 's' }, { name: 'shimla', slug: 's2' }] })).toEqual(['Kasol', 'Shimla']);
    expect(tourRoute({ departureCity: 'Ahmedabad' as never, places: [{ name: 'Jammu', slug: 'j' }] })).toEqual(['Ahmedabad', 'Jammu']);
  });

  it('is empty with fewer than two stops', () => {
    expect(tourRoute({ departureCity: null, places: [{ name: 'Kasol', slug: 'k' }] })).toEqual([]);
    expect(tourRoute({ departureCity: null, places: [] })).toEqual([]);
  });
});

describe('RouteStrip', () => {
  it('lists the stops with the first and last in red tint', () => {
    render(<RouteStrip stops={['Ahmedabad', 'Jammu', 'Srinagar']} />);
    const stops = within(screen.getByRole('list', { name: 'Route' })).getAllByRole('listitem');
    expect(stops.map((stop) => stop.textContent)).toEqual(['Ahmedabad', 'Jammu', 'Srinagar']);
    expect(within(stops[0]).getByText('Ahmedabad')).toHaveClass('bg-redux-crimson-tint', 'text-redux-crimson-dark');
    expect(within(stops[1]).getByText('Jammu')).not.toHaveClass('bg-redux-crimson-tint', 'text-redux-crimson-dark');
    expect(within(stops[2]).getByText('Srinagar')).toHaveClass('bg-redux-crimson-tint', 'text-redux-crimson-dark');
  });

  it('renders nothing without a route', () => {
    const { container } = render(<RouteStrip stops={[]} />);
    expect(container).toBeEmptyDOMElement();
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
