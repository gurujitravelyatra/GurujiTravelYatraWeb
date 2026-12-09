import { fireEvent, render, screen, within } from '@testing-library/react';

import type { CrmTourDetail } from '@/server/crm/types';

import { TourHeader } from '../TourHeader';

/** Round 7, Part B — the tour header below the gallery. */

const openEnquiry = jest.fn();
const openBrochure = jest.fn();
jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry, openBrochure, close: jest.fn() }),
}));

const TOUR: CrmTourDetail = {
  slug: 'test-tour',
  name: 'Test Mountain Tour',
  category: 'Adventure',
  shortDescription: 'A test tagline...',
  coverImageUrl: '',
  price: { amount: 17499, currency: 'INR' },
  durationDays: 10,
  durationNights: 9,
  departureCity: null,
  primaryPlace: null,
  nextDeparture: null,
  hasBrochure: true,
  description: '',
  highlights: [],
  itinerary: [],
  inclusions: [],
  exclusions: [],
  cancellationPolicy: '',
  gallery: [],
  brochureUrl: null,
  places: [],
  route: [],
  pricingOptions: [],
  departures: [],
  seoTitle: '',
  seoDescription: '',
};

describe('TourHeader', () => {
  it('shows the name with its last word as the red italic accent, the tagline in curly quotes, chips, price and both buttons', () => {
    render(<TourHeader tour={TOUR} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Test Mountain Tour');
    expect(within(heading).getByText('Tour').tagName).toBe('EM');
    expect(screen.getByTestId('tour-tagline')).toHaveTextContent('“A test tagline...”');

    const chips = within(screen.getByRole('list', { name: 'Tour facts' })).getAllByRole('listitem');
    expect(chips.map((chip) => chip.textContent)).toEqual(['10 Days 9 Nights', 'Adventure']);
    expect(screen.queryByText(/meal/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Ex\./)).not.toBeInTheDocument();

    expect(screen.getByText('Starting from')).toBeInTheDocument();
    expect(screen.getByTestId('tour-header')).toHaveTextContent('17,499/ person');

    fireEvent.click(screen.getByRole('button', { name: /Plan This Trip/ }));
    expect(openEnquiry).toHaveBeenCalledWith({ label: 'Package', value: 'Test Mountain Tour', tourSlug: 'test-tour' });
    fireEvent.click(screen.getByRole('button', { name: /Download Brochure/ }));
    expect(openBrochure).toHaveBeenCalled();
  });

  it('hides the tagline when the CRM has none, and does not double quotes the CRM already wrote', () => {
    const { rerender } = render(<TourHeader tour={{ ...TOUR, shortDescription: '  ' }} />);
    expect(screen.queryByTestId('tour-tagline')).not.toBeInTheDocument();
    rerender(<TourHeader tour={{ ...TOUR, shortDescription: '"Quoted already"' }} />);
    expect(screen.getByTestId('tour-tagline')).toHaveTextContent(/^“Quoted already”$/);
  });

  it('a one-word name is all accent; no price shows "price on request"; no brochure hides that button; a Group tour says Enquire Now', () => {
    render(<TourHeader tour={{ ...TOUR, name: 'Kashmir', price: null, hasBrochure: false, category: 'Group' }} />);
    expect(within(screen.getByRole('heading', { level: 1 })).getByText('Kashmir').tagName).toBe('EM');
    expect(screen.getByTestId('tour-header')).toHaveTextContent(/price on request/i);
    expect(screen.queryByRole('button', { name: /Download Brochure/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enquire Now/ })).toBeInTheDocument();
  });
});
