import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { firstDayForPlace, routeStops, titleCasePlace } from '@/lib/tour-detail';

import { RouteStrip } from '../RouteStrip';
import { SCROLLSPY_LINE_PX, TourSectionNav } from '../TourSectionNav';

/** Round 8 — the route row (from the CRM `route` field only) and the sticky mini navbar (Round 7, Part C). */

const stop = (place: string, nights: number | null = null) => ({ place, nights });

describe('routeStops', () => {
  it('is the CRM route as sent, in its order, trimmed, without empty stops', () => {
    expect(routeStops([stop(' Ahmedabad '), stop(''), stop('Srinagar', 3), stop('Pahalgam', 2)])).toEqual([stop('Ahmedabad'), stop('Srinagar', 3), stop('Pahalgam', 2)]);
  });

  it('keeps a single stop and is empty only when no stop has a name', () => {
    expect(routeStops([stop('Kasol', 1)])).toEqual([stop('Kasol', 1)]);
    expect(routeStops([stop('  ')])).toEqual([]);
    expect(routeStops([])).toEqual([]);
  });
});

describe('titleCasePlace / firstDayForPlace', () => {
  it('title-cases for display only', () => {
    expect(titleCasePlace('GANDHINAGAR')).toBe('Gandhinagar');
    expect(titleCasePlace('sri nagar')).toBe('Sri Nagar');
    expect(titleCasePlace('KULLU-MANALI')).toBe('Kullu-Manali');
  });

  it('finds the first day whose title names the place as a whole word', () => {
    const days = [
      { day: 1, title: 'GANDHINAGAR TO CHANDIGARH' },
      { day: 2, title: 'ARRIVAL AT CHANDIGARH - SHIMLA SIGHTSEEING' },
      { day: 3, title: 'SHIMLA - KUFRI' },
    ];
    expect(firstDayForPlace(days, 'Shimla')).toBe(2);
    expect(firstDayForPlace(days, 'CHANDIGARH')).toBe(1);
    expect(firstDayForPlace(days, 'Gandhi')).toBeNull();
    expect(firstDayForPlace(days, 'Manali')).toBeNull();
  });
});

const day = (n: number, title: string) => ({ day: n, title, detail: '', from: '', to: '', mode: '', meals: '' });

describe('RouteStrip', () => {
  it('shows Title Case chips, nights badges, Start/End labels and chevrons between', () => {
    const { container } = render(<RouteStrip stops={[stop('AHMEDABAD'), stop('Jammu', 1), stop('SRINAGAR', 3), stop('Ahmedabad')]} days={[]} />);
    const stops = within(screen.getByRole('list', { name: 'Route' })).getAllByTestId('route-stop');
    expect(stops).toHaveLength(4);
    expect(stops[0]).toHaveTextContent('Start');
    expect(stops[0]).toHaveTextContent('Ahmedabad');
    expect(stops[3]).toHaveTextContent('End');
    expect(stops[3]).toHaveTextContent('Ahmedabad');
    expect(stops[2]).toHaveTextContent('Srinagar3N');
    expect(screen.getAllByTestId('route-nights').map((badge) => badge.textContent)).toEqual(['1N', '3N']);
    expect(container.querySelectorAll('li svg')).toHaveLength(3);
    expect(screen.getByRole('list', { name: 'Route' })).toHaveClass('overflow-x-auto', 'no-scrollbar', 'snap-x', 'snap-proximity');
  });

  it('a chip whose place is in a day title scrolls to that day and asks for it to open', () => {
    const target = document.createElement('li');
    target.id = 'itinerary-day-2';
    target.scrollIntoView = jest.fn();
    document.body.appendChild(target);
    const opened = jest.fn();
    window.addEventListener('gty:open-itinerary-day', (event) => opened((event as CustomEvent).detail));
    render(<RouteStrip stops={[stop('Ahmedabad'), stop('Srinagar', 3)]} days={[day(1, 'Ahmedabad to Jammu'), day(2, 'Jammu - SRINAGAR')]} />);
    fireEvent.click(screen.getByRole('button', { name: /Srinagar, 3 nights\. Go to day 2/ }));
    expect(opened).toHaveBeenCalledWith(2);
    expect(target.scrollIntoView).toHaveBeenCalled();
    target.remove();
  });

  it('renders nothing for an empty route', () => {
    expect(render(<RouteStrip stops={[]} days={[]} />).container).toBeEmptyDOMElement();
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
