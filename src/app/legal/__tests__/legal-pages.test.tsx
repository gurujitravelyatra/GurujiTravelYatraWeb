import { act, render, screen, within } from '@testing-library/react';

import PrivacyPolicyPage from '../../privacy-policy/page';
import TermsAndConditionsPage from '../../terms-and-conditions/page';
import LegacyPrivacyPolicyPage from '../privacy-policy/page';
import LegacyTermsAndConditionsPage from '../terms-and-conditions/page';
import { PRIVACY_POLICY } from '@/content/legal/privacy-policy';
import { TERMS_AND_CONDITIONS } from '@/content/legal/terms-and-conditions';
import { LEGAL_PLACEHOLDERS, TO_BE_CONFIRMED } from '@/content/legal/legal-placeholders';
import { renderLegalText } from '@/components/legal/LegalDocumentPage';

const permanentRedirect = jest.fn();
jest.mock('next/navigation', () => ({
  permanentRedirect: (url: string) => permanentRedirect(url),
}));

// SiteShell is an async Server Component (CRM chrome); these tests are about the legal pages' own content.
jest.mock('@/components/layout/SiteShell', () => ({
  SiteShell: ({ children }: { children: React.ReactNode }) => (
    <div className="site">
      <main>{children}</main>
      <footer>stub footer</footer>
    </div>
  ),
}));

jest.mock('@/server/crm/client', () => ({
  getSite: () =>
    Promise.resolve({
      settings: {
        email: 'office@example.test',
        address: 'Office 317, 3rd floor, ABC Campus, Ahmedabad, Gujarat 380026',
        phone: '',
        whatsappNumber: '',
      },
    }),
}));

const pages = [
  { name: 'Privacy Policy', Page: PrivacyPolicyPage, doc: PRIVACY_POLICY, accent: 'Policy', count: 13 },
  { name: 'Terms & Conditions', Page: TermsAndConditionsPage, doc: TERMS_AND_CONDITIONS, accent: 'Conditions', count: 20 },
] as const;

describe.each(pages)('$name page (Round 9, Part 4)', ({ name, Page, doc, accent, count }) => {
  async function renderPage() {
    const ui = await Page();
    return render(ui);
  }

  it('has the inner-page header: breadcrumb, LEGAL eyebrow, heading with the last word in red italic, last updated', async () => {
    await renderPage();
    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumb).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(within(breadcrumb).getByText(name)).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Legal')).toBeInTheDocument();
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent(name);
    expect(within(heading).getByText(accent).tagName).toBe('EM');
    expect(screen.getByText(/^Last updated: /)).toBeInTheDocument();
  });

  it(`has ${count} numbered sections, each linked from the table of contents`, async () => {
    await renderPage();
    expect(doc.sections).toHaveLength(count);
    const toc = screen.getByTestId('legal-toc');
    for (const [index, section] of doc.sections.entries()) {
      const heading = screen.getByRole('heading', { level: 2, name: `${index + 1}. ${section.title}` });
      expect(heading.closest('section')).toHaveAttribute('id', section.id);
      expect(within(toc).getAllByRole('link', { name: `${index + 1}. ${section.title}` })[0]).toHaveAttribute('href', `#${section.id}`);
    }
    expect(new Set(doc.sections.map((s) => s.id)).size).toBe(count);
  });

  it('ends with a contact card from the CRM site settings', async () => {
    await renderPage();
    const card = screen.getByTestId('legal-contact-card');
    expect(card).toHaveTextContent('Guruji Travel Yatra');
    expect(card).toHaveTextContent('Office 317, 3rd floor, ABC Campus');
    expect(within(card).getByRole('link', { name: 'office@example.test' })).toHaveAttribute('href', 'mailto:office@example.test');
    expect(within(card).getByRole('link', { name: '+91 90999 57658' })).toHaveAttribute('href', 'tel:+919099957658');
    expect(within(card).getByRole('link', { name: '+91 91572 49840' })).toHaveAttribute('href', 'tel:+919157249840');
    expect(within(card).getByRole('link', { name: 'Message us on WhatsApp' })).toHaveAttribute('href', expect.stringContaining('wa.me'));
  });

  it('shows unconfirmed facts as a visible [TO BE CONFIRMED], never a made-up value', async () => {
    await renderPage();
    const marks = document.querySelectorAll('mark[data-tbc]');
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of Array.from(marks)) expect(mark).toHaveTextContent(TO_BE_CONFIRMED);
    expect(document.body.innerHTML).not.toMatch(/\{\{\w+\}\}/);
    // Nothing on the page tells the reader it is a draft for a lawyer (that note belongs in the developer report).
    expect(document.body.textContent).not.toMatch(/legal professional/i);
  });
});

describe('legal text placeholders', () => {
  it('fills a known value and marks a missing one', () => {
    const { container } = render(<p>{renderLegalText('GSTIN {{gstin}} at {{city}}', { gstin: null, city: 'Ahmedabad' })}</p>);
    expect(container).toHaveTextContent(`GSTIN ${TO_BE_CONFIRMED} at Ahmedabad`);
    expect(container.querySelector('mark')).toHaveAttribute('data-tbc', 'gstin');
  });

  it('every placeholder the owner must fill is still unset (so the report list is complete)', () => {
    expect(Object.values(LEGAL_PLACEHOLDERS).every((value) => value === null)).toBe(true);
  });

  it('cancellation tables show a [TO BE CONFIRMED] row until charges are entered', async () => {
    render(await TermsAndConditionsPage());
    const tables = screen.getAllByRole('table');
    expect(tables.map((t) => t.querySelector('caption')?.textContent)).toEqual(['Domestic trips', 'International trips']);
    for (const table of tables) expect(table).toHaveTextContent(`${TO_BE_CONFIRMED}${TO_BE_CONFIRMED}`);
  });
});

describe('old /legal/* addresses', () => {
  it('redirect permanently to the new pages', () => {
    act(() => {
      LegacyPrivacyPolicyPage();
      LegacyTermsAndConditionsPage();
    });
    expect(permanentRedirect).toHaveBeenCalledWith('/privacy-policy');
    expect(permanentRedirect).toHaveBeenCalledWith('/terms-and-conditions');
  });
});
