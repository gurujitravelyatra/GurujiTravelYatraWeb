import { render, screen, within } from '@testing-library/react';

import { Footer } from '../Footer';
import { resolveSiteContact } from '@/lib/site-contact';

const contact = resolveSiteContact(null);
const PHONE_DISPLAY = contact.phoneDisplay;
const EMAIL = contact.email;

describe('Footer', () => {
  it('renders the Quick Links column pointing at the five real routes', () => {
    render(<Footer contact={contact} />);

    const expected = [
      ['Home', '/'],
      ['Tour Packages', '/tour-packages'],
      ['Group Tours', '/group-tours'],
      ['Customized Tours', '/customize-tours'],
      ['About Us', '/about-us'],
    ] as const;

    for (const [label, href] of expected) {
      expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
    }
  });

  /**
   * Design review 2026-11-01: "Top Destinations" and "Support" were removed
   * completely (data and links, not just hidden) — this is the regression
   * guard for that. `places` is no longer even a `Footer` prop (see
   * `SiteShell`, which stopped fetching `GET /public/places` for it).
   */
  it('renders no Top Destinations or Support column, and no link to any removed Support route or /legal/faqs', () => {
    render(<Footer contact={contact} />);

    expect(screen.queryByText('Top Destinations')).not.toBeInTheDocument();
    expect(screen.queryByText('Support')).not.toBeInTheDocument();

    const removedLabels = ['Travel Tips', 'Cancellation Policy', 'Refund Policy', 'FAQs'];
    for (const label of removedLabels) {
      expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
    }

    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('href')).not.toBe('/legal/faqs');
    }
  });

  it('links Terms & Conditions and Privacy Policy next to the copyright (Round 9, Part 4)', () => {
    render(<Footer contact={contact} />);
    const legal = screen.getByRole('navigation', { name: 'Legal' });
    expect(legal.parentElement).toHaveTextContent(/All Rights Reserved/);
    expect(within(legal).getByRole('link', { name: 'Terms & Conditions' })).toHaveAttribute('href', '/terms-and-conditions');
    expect(within(legal).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy-policy');
  });

  it('renders the real phone/email as actionable tel: and mailto: links', () => {
    render(<Footer contact={contact} />);

    expect(screen.getByRole('link', { name: new RegExp(PHONE_DISPLAY.replace(/\+/g, '\\+')) })).toHaveAttribute(
      'href',
      `tel:${contact.phoneTel}`
    );
    expect(screen.getByRole('link', { name: new RegExp(EMAIL) })).toHaveAttribute('href', `mailto:${EMAIL}`);
  });

  /** Brief §D (2026-11-14): the address is now a Google Maps link, built from the CRM address text (no lat/long field exists on `CrmSiteSettings`). */
  it('links the address to a Google Maps search for it, opened in a new tab', () => {
    render(<Footer contact={contact} />);

    const mapsLink = screen.getByRole('link', { name: /^Open our office location in Google Maps/ });
    expect(mapsLink).toHaveAttribute('href', contact.addressMapsUrl);
    expect(mapsLink).toHaveAttribute('target', '_blank');
    expect(mapsLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(mapsLink).toHaveTextContent(contact.address);
  });

  /**
   * Design review 2026-11-04: YouTube, Facebook, X (Twitter) and LinkedIn
   * were removed completely — they were never real links (every one pointed
   * at a bare `#` stub). Instagram and WhatsApp are the only two social
   * links the business actually uses, and both resolve to a real URL.
   */
  it('links Instagram, Facebook and WhatsApp, and renders no other social button', () => {
    render(<Footer contact={contact} />);

    const instagram = screen.getByRole('link', { name: 'Instagram' });
    expect(instagram).toHaveAttribute('href', contact.instagramUrl);
    expect(instagram).toHaveAttribute('rel', 'noopener noreferrer');

    const whatsapp = screen.getByRole('link', { name: 'WhatsApp' });
    expect(whatsapp).toHaveAttribute('href', contact.whatsappUrl);
    expect(whatsapp).toHaveAttribute('rel', 'noopener noreferrer');

    // Round 5, Part 3: Facebook is back, from the owner-given constant (no CRM field exists).
    const facebook = screen.getByRole('link', { name: 'Guruji Travel Yatra on Facebook' });
    expect(facebook).toHaveAttribute('href', 'https://www.facebook.com/gurujitravelyatra/');
    expect(facebook).toHaveAttribute('target', '_blank');
    expect(facebook).toHaveAttribute('rel', 'noopener noreferrer');
    expect(facebook.className).toBe(instagram.className);

    for (const label of ['YouTube', 'X (Twitter)', 'LinkedIn']) {
      expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
    }
  });

  it('exposes no admin, login, dashboard or CMS surface anywhere', () => {
    const { container } = render(<Footer contact={contact} />);

    for (const link of Array.from(container.querySelectorAll('a'))) {
      expect(link.getAttribute('href')).not.toMatch(/admin|login|sign-?in|dashboard|cms|wp-/i);
    }
    expect(container.textContent).not.toMatch(/\b(admin|log ?in|sign ?in|dashboard)\b/i);
  });

  it('renders the copyright bar with the CURRENT year, not a hardcoded one', () => {
    render(<Footer contact={contact} />);

    const currentYear = new Date().getFullYear();
    expect(
      screen.getByText(new RegExp(`© ${currentYear} Guruji Travel Yatra\\. All Rights Reserved\\.`))
    ).toBeInTheDocument();
  });

  it('computes the copyright year from the clock (proved by moving the clock)', () => {
    jest.useFakeTimers().setSystemTime(new Date('2031-03-04T10:00:00Z'));
    try {
      render(<Footer contact={contact} />);
      expect(screen.getByText(/© 2031 Guruji Travel Yatra/)).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it('marks the decorative mountain art as hidden from assistive tech', () => {
    const { container } = render(<Footer contact={contact} />);

    const band = container.querySelector('[aria-hidden="true"]');
    expect(band).toBeInTheDocument();
    expect(within(container).queryByRole('img', { name: /mountain/i })).not.toBeInTheDocument();
  });
});

describe('Footer, round 4 part 7', () => {
  it('no longer shows the "Creating journeys..." line', () => {
    render(<Footer contact={contact} />);
    expect(screen.queryByText(/Creating journeys that touch your soul/)).not.toBeInTheDocument();
  });

  it('shows both phone numbers as tel: links, the CRM one first', () => {
    render(<Footer contact={contact} />);
    const phones = screen.getAllByRole('link').filter((link) => link.getAttribute('href')?.startsWith('tel:'));
    expect(phones.map((link) => link.getAttribute('href'))).toEqual([`tel:${contact.phoneTel}`, 'tel:+919157249840']);
    expect(phones[1]).toHaveTextContent('+91 91572 49840');
  });
});
