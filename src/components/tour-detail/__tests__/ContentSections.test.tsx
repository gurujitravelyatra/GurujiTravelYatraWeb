import { fireEvent, render, screen, within } from '@testing-library/react';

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

  it('departures show a readable date and seats', () => {
    render(<DeparturesSection departures={[{ date: '2026-07-10', returnDate: null, price: null, seatsLeft: 4, soldOut: false }]} headingId="d" />);
    expect(screen.getByText('10 Jul 2026')).toBeInTheDocument();
    expect(screen.getByText('4 seats left')).toBeInTheDocument();
  });
});
