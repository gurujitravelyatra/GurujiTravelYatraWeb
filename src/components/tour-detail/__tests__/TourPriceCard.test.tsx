import { fireEvent, render, screen } from '@testing-library/react';

import { TourPriceCard, type TourPriceCardProps } from '../TourPriceCard';

/** Round 8 — the sticky price card beside the itinerary. */

const mockOpenEnquiry = jest.fn();
jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: mockOpenEnquiry, openBrochure: jest.fn(), close: jest.fn() }),
}));

const PROPS: TourPriceCardProps = {
  tourName: 'Full Himchal',
  slug: 'shimla-manali-kasol-tour-package',
  category: 'Adventure',
  priceLabel: '₹17,500',
  duration: '10 Days / 9 Nights',
  nightsLine: 'Shimla 2N · Kasol 1N',
  whatsappHref: 'https://wa.me/919099957658?text=Hello%2C%20I%20want%20details%20about%20the%20Full%20Himchal%20tour.',
  phoneTel: '+919099957658',
  phoneDisplay: '+91 90999 57658',
};

describe('TourPriceCard', () => {
  beforeEach(() => mockOpenEnquiry.mockClear());

  it('shows the tour, "From <price> / person", the duration and the nights per place', () => {
    render(<TourPriceCard {...PROPS} />);
    const card = screen.getByTestId('tour-price-card');
    expect(card).toHaveTextContent('Full Himchal');
    expect(card).toHaveTextContent(/From\s*₹\s?17,500\s*\/ person/);
    expect(card).toHaveTextContent('10 Days / 9 Nights');
    expect(screen.getByTestId('tour-price-card-nights')).toHaveTextContent('Shimla 2N · Kasol 1N');
  });

  it('hides the nights line without route nights, and the From line without a price', () => {
    render(<TourPriceCard {...PROPS} nightsLine="" priceLabel={null} />);
    expect(screen.queryByTestId('tour-price-card-nights')).not.toBeInTheDocument();
    expect(screen.getByTestId('tour-price-card')).not.toHaveTextContent('From');
  });

  it('Plan This Trip opens our enquiry popup with this tour; WhatsApp names the tour; the phone is a tel: link', () => {
    render(<TourPriceCard {...PROPS} />);
    fireEvent.click(screen.getByRole('button', { name: 'Plan This Trip' }));
    expect(mockOpenEnquiry).toHaveBeenCalledWith({ label: 'Package', value: 'Full Himchal', tourSlug: 'shimla-manali-kasol-tour-package' });
    expect(screen.getByRole('link', { name: /Chat on WhatsApp/ })).toHaveAttribute('href', PROPS.whatsappHref);
    expect(screen.getByRole('link', { name: /\+91 90999 57658/ })).toHaveAttribute('href', 'tel:+919099957658');
  });

  it('a Group tour says "Enquire Now", like its header', () => {
    render(<TourPriceCard {...PROPS} category="Group" />);
    expect(screen.getByRole('button', { name: 'Enquire Now' })).toBeInTheDocument();
  });
});
