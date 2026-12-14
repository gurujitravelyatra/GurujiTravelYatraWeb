import { fireEvent, render, screen, within } from '@testing-library/react';

const mockOpenDepartureEnquiry = jest.fn();
jest.mock('@/components/modals/modal-context', () => ({ useModal: () => ({ openDepartureEnquiry: mockOpenDepartureEnquiry }) }));

import { ItineraryAccordion } from '../ItineraryAccordion';
import { DeparturesSection, InclusionsSection, OverviewSection } from '../TourContentSections';

/** Round 7, Part D — itinerary accordion and the content boxes. */

const DAYS = [
  { day: 1, title: 'Test start', detail: 'First day text.\nSecond line.' },
  { day: 2, title: 'Test middle', detail: 'Middle day text.' },
  { day: 3, title: 'Test end', detail: 'Last day text.' },
];

describe('ItineraryAccordion', () => {
  it('heads with "<N> days, day by day" and opens the first day only', () => {
    render(<ItineraryAccordion days={DAYS} headingId="h" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('3 days, day by day');
    expect(screen.getByText('Tap a day to expand.')).toBeInTheDocument();

    const buttons = within(screen.getByTestId('itinerary')).getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false']);
    const firstPanel = document.getElementById(buttons[0].getAttribute('aria-controls')!)!;
    expect(firstPanel).toHaveClass('grid-rows-[1fr]');
    expect(firstPanel).not.toHaveAttribute('inert');
    const secondPanel = document.getElementById(buttons[1].getAttribute('aria-controls')!)!;
    expect(secondPanel).toHaveClass('grid-rows-[0fr]', 'transition-[grid-template-rows]', 'duration-300', 'ease-out');
    expect(secondPanel).toHaveAttribute('inert');
  });

  it('a day toggles, and "Expand all" / "Collapse all" open and close every day', () => {
    render(<ItineraryAccordion days={DAYS} headingId="h" />);
    const buttons = within(screen.getByTestId('itinerary')).getAllByRole('button');
    fireEvent.click(buttons[1]);
    expect(buttons[1]).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(buttons[0]);
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(buttons.every((button) => button.getAttribute('aria-expanded') === 'true')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }));
    expect(buttons.every((button) => button.getAttribute('aria-expanded') === 'false')).toBe(true);
  });

  it('shows each day number as a two-digit badge and keeps the CRM text line breaks', () => {
    render(<ItineraryAccordion days={DAYS} headingId="h" />);
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText(/First day text/)).toHaveClass('whitespace-pre-line');
  });
});

describe('ItineraryAccordion day cards (Round 8)', () => {
  const CHIP_DAYS = [
    { day: 1, title: 'GANDHINAGAR TO CHANDIGARH', detail: 'We depart by train.\nMeals : No', from: 'Gandhinagar', to: 'Chandigarh', mode: 'Train' },
    { day: 2, title: 'Shimla sightseeing', detail: 'Visit the Ridge.', meals: 'Lunch & Dinner' },
    { day: 3, title: 'Rest day', detail: 'Free day.' },
  ];

  it('route and meals chips: field, "Meals :" fallback (removed from the text), none', () => {
    render(<ItineraryAccordion days={CHIP_DAYS} headingId="h" />);
    expect(screen.getByText('Tap a day to expand. Meals and route for every leg, exactly as planned.')).toBeInTheDocument();
    const cards = screen.getAllByTestId('day-card');

    expect(within(cards[0]).getByTestId('day-route')).toHaveTextContent('Gandhinagar → Chandigarh · Train');
    const noMeals = within(cards[0]).getByTestId('day-meals');
    expect(noMeals).toHaveTextContent('Meals : No meals');
    expect(noMeals).toHaveAttribute('data-source', 'fallback');
    expect(noMeals).toHaveClass('bg-gray-50', 'text-gray-500');
    expect(within(cards[0]).getByText('We depart by train.')).toBeInTheDocument();
    expect(within(cards[0]).queryByText(/Meals : No$/)).not.toBeInTheDocument();

    const meals = within(cards[1]).getByTestId('day-meals');
    expect(meals).toHaveTextContent('Meals : Lunch & Dinner');
    expect(meals).toHaveAttribute('data-source', 'field');
    expect(meals).toHaveClass('bg-emerald-50', 'text-emerald-700', 'border-emerald-100');
    expect(within(cards[1]).queryByTestId('day-route')).not.toBeInTheDocument();

    expect(within(cards[2]).queryByRole('list')).not.toBeInTheDocument();
  });

  it('open and closed card styles; the title is the CRM text as written, on one line', () => {
    render(<ItineraryAccordion days={CHIP_DAYS} headingId="h" />);
    const cards = screen.getAllByTestId('day-card');
    expect(cards[0]).toHaveClass('border-redux-crimson/30', 'shadow-tour-day-open');
    expect(cards[1]).toHaveClass('border-gray-200', 'hover:border-gray-300');
    expect(within(cards[0]).getByText('01')).toHaveClass('bg-redux-crimson', 'text-white');
    expect(within(cards[1]).getByText('02')).toHaveClass('bg-redux-crimson-tint');
    expect(within(cards[0]).getByText('GANDHINAGAR TO CHANDIGARH')).toHaveClass('truncate');
  });

  it('the sub line promises meals and route only when the days carry both', () => {
    const { unmount } = render(<ItineraryAccordion days={DAYS} headingId="h" />);
    expect(screen.getByText('Tap a day to expand.')).toBeInTheDocument();
    unmount();
    // Meals chips (from "Meals :" lines) but no route on any day: no promise of a route.
    render(<ItineraryAccordion days={[{ day: 1, title: 'A', detail: 'x\nMeals : Dinner.' }]} headingId="h" />);
    expect(screen.getByText('Tap a day to expand.')).toBeInTheDocument();
    expect(screen.getByTestId('day-meals')).toHaveTextContent('Meals : Dinner');
  });
});

describe('content sections', () => {
  it('Inclusions & Exclusions: two cards with check and cross items, and the fare in the sub line', () => {
    render(<InclusionsSection inclusions={['Stay', 'Guide']} exclusions={['Flights']} priceLabel="₹17,499" headingId="i" />);
    expect(screen.getByText('Everything the ₹17,499 fare takes care of, and what it doesn\'t.')).toBeInTheDocument();
    expect(within(screen.getByTestId('inclusions-card')).getAllByRole('listitem')).toHaveLength(2);
    expect(within(screen.getByTestId('exclusions-card')).getByText('Flights')).toBeInTheDocument();
    expect(within(screen.getByTestId('inclusions-card')).getByRole('heading')).toHaveTextContent("What's included");
  });

  it('only the cards that have items render', () => {
    render(<InclusionsSection inclusions={['Stay']} exclusions={[]} priceLabel={null} headingId="i" />);
    expect(screen.queryByTestId('exclusions-card')).not.toBeInTheDocument();
    expect(screen.getByText("What the fare takes care of, and what it doesn't.")).toBeInTheDocument();
  });

  it('overview shows the description and highlights in a white card', () => {
    render(<OverviewSection tour={{ description: 'About text.', highlights: ['Lake view'] }} headingId="o" />);
    expect(screen.getByText('About text.')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Highlights' })).getByText('Lake view')).toBeInTheDocument();
  });

  it('departures list each date with return date, differing price, note and status; Enquire opens the popup with the date', () => {
    render(
      <DeparturesSection
        tourName="Kashmir Tour"
        tourSlug="kashmir"
        headingId="d"
        rows={[
          { date: '2026-12-17', returnDate: '2026-12-24', price: { amount: 15000, currency: 'INR' }, note: 'Train both ways', status: 'few', seatsLeft: 3 },
          { date: '2026-12-20', returnDate: null, price: null, note: '', status: 'sold-out', seatsLeft: 0 },
        ]}
      />
    );
    const rows = screen.getAllByTestId('tour-departure');
    expect(rows[0]).toHaveTextContent('Thu, 17 Dec 2026');
    expect(rows[0]).toHaveTextContent('Thu, 24 Dec 2026');
    expect(rows[0]).toHaveTextContent('₹15,000 / person');
    expect(rows[0]).toHaveTextContent('Train both ways');
    expect(rows[0]).toHaveTextContent('Few seats left');
    expect(rows[1]).toHaveTextContent('Sold out');
    expect(within(rows[1]).queryByRole('button')).toBeNull();
    fireEvent.click(within(rows[0]).getByRole('button', { name: 'Enquire about Kashmir Tour on 17 Dec 2026' }));
    expect(mockOpenDepartureEnquiry).toHaveBeenCalledWith({ tourName: 'Kashmir Tour', tourSlug: 'kashmir', date: '2026-12-17', dateLabel: '17 Dec 2026' });
  });
});
