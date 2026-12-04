import { render, screen } from '@testing-library/react';

import { WhatsAppCtaSection, whatsappDisplayNumber } from '../WhatsAppCtaSection';
import { resolveSiteContact } from '@/lib/site-contact';

jest.mock('@/components/modals/modal-context', () => ({
  useModal: () => ({ modal: null, openEnquiry: jest.fn(), openBrochure: jest.fn(), close: jest.fn() }),
}));

describe('Round 5, Part 2 — the WhatsApp number block', () => {
  it('is one WhatsApp link with the prefilled text, a new tab and the brief’s accessible name', () => {
    render(<WhatsAppCtaSection contact={resolveSiteContact(null)} />);

    const link = screen.getByRole('link', { name: /^Chat with Guruji Travel Yatra on WhatsApp/ });
    expect(link).toHaveAttribute('href', 'https://wa.me/919099957658?text=Hello%2C%20I%20want%20details%20about%20your%20tours.');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveTextContent("Don't wait any longer, Contact us!");
    expect(link).toHaveTextContent('+91 90999 57658');
    expect(link.querySelector('[data-testid="whatsapp-logo"]')).not.toBeNull();
    expect(link).toHaveClass('font-marketing');
  });

  it('shows the number the link opens, taken from the CRM WhatsApp setting', () => {
    const contact = resolveSiteContact({ whatsappNumber: '+91 98765 43210' } as Parameters<typeof resolveSiteContact>[0]);
    render(<WhatsAppCtaSection contact={contact} />);

    const link = screen.getByRole('link', { name: /^Chat with Guruji Travel Yatra on WhatsApp/ });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(link).toHaveTextContent('+91 98765 43210');
  });

  it('formats Indian numbers and leaves others as plain digits', () => {
    expect(whatsappDisplayNumber('https://wa.me/919099957658')).toBe('+91 90999 57658');
    expect(whatsappDisplayNumber('https://wa.me/447700900123')).toBe('+447700900123');
    expect(whatsappDisplayNumber('https://example.com/')).toBeNull();
  });
});
