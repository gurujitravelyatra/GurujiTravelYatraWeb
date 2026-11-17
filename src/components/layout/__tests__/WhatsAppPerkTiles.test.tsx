import { fireEvent, render, screen } from '@testing-library/react';

import { WhatsAppPerkTiles } from '../WhatsAppPerkTiles';

const openEnquiry = jest.fn();
jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ openEnquiry }),
}));

describe('WhatsApp section tiles (round 4, part 6c)', () => {
  beforeEach(() => openEnquiry.mockClear());

  it.each(['Quick Response', 'Personalized Assistance', 'Get Itinerary & Quotes'])(
    '"%s" is a button that opens the enquiry popup with the tile name as its context chip',
    (label) => {
      render(<WhatsAppPerkTiles phoneTel="+919099957658" />);
      const tile = screen.getByRole('button', { name: label });
      expect(tile).toHaveClass('focus-visible:ring-2', 'hover:-translate-y-1');
      fireEvent.click(tile);
      expect(openEnquiry).toHaveBeenCalledWith({ label: 'Topic', value: label });
    }
  );

  it('"Travel Consultation" is a tel: link that starts a phone call', () => {
    render(<WhatsAppPerkTiles phoneTel="+919099957658" />);
    const link = screen.getByRole('link', { name: 'Travel Consultation' });
    expect(link).toHaveAttribute('href', 'tel:+919099957658');
    expect(link).toHaveClass('focus-visible:ring-2', 'hover:-translate-y-1');
  });
});
