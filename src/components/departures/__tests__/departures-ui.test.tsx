import { fireEvent, render, screen, within } from '@testing-library/react';

const mockOpenDepartureEnquiry = jest.fn();
jest.mock('@/components/modals/modal-context', () => ({ useModal: () => ({ openDepartureEnquiry: mockOpenDepartureEnquiry }) }));
import type { DepartureMonth, UpcomingDeparture } from '@/lib/departures';

import { DeparturesBrowser } from '../DeparturesBrowser';
import { UpcomingDeparturesSection } from '../UpcomingDeparturesSection';

/** Round 10, section 2 — the home "Upcoming departures" section and the /departures list. */

const dep = (slug: string, date: string, extra: Partial<UpcomingDeparture> = {}): UpcomingDeparture => ({
  key: `${slug}-${date}`,
  slug,
  name: `Tour ${slug}`,
  category: 'Adventure',
  coverImageUrl: '',
  coverImageAlt: `Tour ${slug}`,
  primaryPlace: 'Kasol',
  price: { amount: 12500, currency: 'INR' },
  durationDays: 8,
  durationNights: 7,
  date,
  month: date.slice(0, 7),
  note: '',
  status: null,
  ...extra,
});

const MONTHS: DepartureMonth[] = [
  { month: '2026-12', label: 'Dec 2026', departures: [] },
  {
    month: '2027-01',
    label: 'Jan 2027',
    departures: [
      dep('a', '2027-01-07', { note: 'ONE WAY TRAIN 3AC + RETURN FLIGHT', status: 'few' }),
      dep('b', '2027-01-21', { status: 'sold-out', category: 'Group' }),
    ],
  },
  { month: '2027-02', label: 'Feb 2027', departures: [dep('c', '2027-02-03')] },
];

describe('UpcomingDeparturesSection', () => {
  it('selects the first month with departures and shows its cards', () => {
    render(<UpcomingDeparturesSection months={MONTHS} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Dec 20260', 'Jan 20272', 'Feb 20271']);
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    const cards = screen.getAllByTestId('departure-card');
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveAttribute('href', '/tour-packages/a#departures');
    expect(cards[0]).toHaveTextContent('7N / 8D');
    expect(cards[0]).toHaveTextContent('From ₹12,500 / person');
    expect(cards[0]).toHaveTextContent('Few seats left');
    expect(within(cards[0]).getByTestId('departure-note')).toHaveClass('truncate');
    expect(within(cards[0]).getByTestId('departure-date-block')).toHaveTextContent('Thu7Jan');
    // Sold out: greyed and not a link.
    expect(cards[1].tagName).toBe('DIV');
    expect(cards[1]).toHaveAttribute('data-sold-out');
    expect(cards[1]).toHaveTextContent('Sold out');
    expect(screen.getByRole('link', { name: /View all departures/ })).toHaveAttribute('href', '/departures');
  });

  it('switches month on a tab click', () => {
    render(<UpcomingDeparturesSection months={MONTHS} />);
    fireEvent.click(screen.getByRole('tab', { name: /Feb 2027/ }));
    expect(screen.getAllByTestId('departure-card')).toHaveLength(1);
    expect(screen.getByTestId('departure-card')).toHaveAttribute('href', '/tour-packages/c#departures');
  });
});

describe('DeparturesBrowser', () => {
  it('stacks months, filters by category, and Enquire opens the popup with the date', () => {
    render(<DeparturesBrowser months={MONTHS.filter((month) => month.departures.length > 0)} />);
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Jan 2027', 'Feb 2027']);
    expect(screen.getAllByTestId('departure-row')).toHaveLength(3);
    // The sold-out row has no Enquire button.
    expect(within(screen.getAllByTestId('departure-row')[1]).queryByRole('button')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Group' }));
    expect(screen.getAllByTestId('departure-row')).toHaveLength(1);
    expect(screen.getByText('1 upcoming departure')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All tours' }));
    fireEvent.click(screen.getByRole('button', { name: 'Enquire about Tour a on 7 Jan 2027' }));
    expect(mockOpenDepartureEnquiry).toHaveBeenCalledWith({ tourName: 'Tour a', tourSlug: 'a', date: '2027-01-07', dateLabel: '7 Jan 2027' });
  });
});
