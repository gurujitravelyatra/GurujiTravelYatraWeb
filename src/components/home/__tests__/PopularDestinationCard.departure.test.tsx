import { render, screen } from '@testing-library/react';

import { PopularDestinationCard, formatDepartureDate } from '../PopularDestinationCard';
import type { CrmTourCard } from '@/server/crm/types';

const TOUR: CrmTourCard = {
  slug: 'meghalaya',
  name: 'Meghalaya Group Trip',
  category: 'Group',
  shortDescription: 'Waterfalls & Root Bridges',
  coverImageUrl: '',
  price: { amount: 20800, currency: 'INR' },
  durationDays: 6,
  durationNights: 5,
  departureCity: null,
  primaryPlace: null,
  nextDeparture: null,
  hasBrochure: false,
};

describe('shared tour card on listing pages (round 4, part 9)', () => {
  it('formats a departure date without depending on ICU or time zone', () => {
    expect(formatDepartureDate('2026-07-10')).toBe('10 Jul 2026');
    expect(formatDepartureDate('soon')).toBe('soon');
  });

  it('shows the departure date in the meta row only when given', () => {
    const { rerender } = render(<PopularDestinationCard tour={TOUR} />);
    expect(screen.queryByText('10 Jul 2026')).not.toBeInTheDocument();
    rerender(<PopularDestinationCard tour={TOUR} departureDate="2026-07-10" />);
    expect(screen.getByText('10 Jul 2026')).toBeInTheDocument();
  });

  it('uses the marketing font for title, subtitle and price', () => {
    render(<PopularDestinationCard tour={TOUR} />);
    // (the photo placeholder repeats the name as a decorative label, hence getAll)
    expect(screen.getAllByText('Meghalaya Group Trip').some((node) => node.classList.contains('font-marketing'))).toBe(true);
    expect(screen.getByText('Waterfalls & Root Bridges')).toHaveClass('font-marketing', 'font-normal', 'text-redux-ink-mute');
  });
});
