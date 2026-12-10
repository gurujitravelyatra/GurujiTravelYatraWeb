import Link from 'next/link';
import type { ReactNode } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

import { GTY_SECOND_PHONE_DISPLAY, GTY_SECOND_PHONE_TEL } from '@/lib/gty-contact';
import type { SiteContact } from '@/lib/site-contact';
import { LEGAL_LAST_UPDATED, LEGAL_PLACEHOLDERS, TO_BE_CONFIRMED } from '@/content/legal/legal-placeholders';
import type { LegalBlock, LegalDocument } from '@/content/legal/types';

import { LegalToc } from './LegalToc';

export const LEGAL_COMPANY_NAME = 'Guruji Travel Yatra';
export const LEGAL_WEBSITE = 'gurujitravelyatra.com';
export const LEGAL_JURISDICTION = 'Ahmedabad, Gujarat, India';

export interface LegalDocumentPageProps {
  doc: LegalDocument;
  /** From the CRM site settings (`resolveSiteContact`). */
  contact: SiteContact;
}

type TokenValues = Record<string, string | null>;

/** `{{key}}` -> its value; an unknown or empty value shows a visible "[TO BE CONFIRMED]" mark. */
export function renderLegalText(text: string, values: TokenValues): ReactNode[] {
  return text.split(/(\{\{\w+\}\})/).map((part, index) => {
    const match = /^\{\{(\w+)\}\}$/.exec(part);
    if (!match) return part;
    const value = values[match[1]];
    if (value) return value;
    return (
      <mark key={index} data-tbc={match[1]} className="rounded bg-amber-100 px-1 font-semibold text-amber-900">
        {TO_BE_CONFIRMED}
      </mark>
    );
  });
}

function Block({ block, values }: { block: LegalBlock; values: TokenValues }) {
  const text = (value: string) => renderLegalText(value, values);
  switch (block.kind) {
    case 'p':
      return <p>{text(block.text)}</p>;
    case 'note':
      return (
        <p className="rounded-2xl border border-red-100 bg-redux-crimson-tint px-5 py-3 font-semibold text-redux-crimson-dark">{text(block.text)}</p>
      );
    case 'ul':
      return (
        <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-redux-crimson">
          {block.items.map((item) => (
            <li key={item}>{text(item)}</li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <div className="overflow-x-auto rounded-2xl border border-stone-200">
          <table className="w-full border-collapse text-left text-[15px]">
            <caption className="bg-redux-cream px-4 py-2.5 text-left text-sm font-bold text-redux-ink">{block.caption}</caption>
            <thead>
              <tr className="border-y border-stone-200 bg-stone-50">
                {block.head.map((cell) => (
                  <th key={cell} scope="col" className="px-4 py-2.5 font-semibold text-redux-ink">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index} className="border-t border-stone-100 first:border-t-0">
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-4 py-2.5 align-top">
                      {cell === TO_BE_CONFIRMED ? renderLegalText('{{__missing}}', values) : text(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/**
 * Round 9, Part 4 — the shared layout of /terms-and-conditions and
 * /privacy-policy, in the site's own language: cream page, breadcrumb, red
 * "LEGAL" eyebrow, Playfair heading with the last word in red italic, a
 * sticky table of contents on the left (lg and up; a collapsible "On this
 * page" menu below lg) and the text in a white card, ~70 characters a line,
 * 16px, numbered sections, ending with a contact card from the CRM site
 * settings. Print: only the document (see `globals.css`).
 *
 * Server Component; only the table of contents runs in the browser.
 */
export function LegalDocumentPage({ doc, contact }: LegalDocumentPageProps) {
  const values: TokenValues = {
    ...LEGAL_PLACEHOLDERS,
    companyName: LEGAL_COMPANY_NAME,
    website: LEGAL_WEBSITE,
    jurisdiction: LEGAL_JURISDICTION,
    email: contact.email,
    phone: contact.phoneDisplay,
    secondPhone: GTY_SECOND_PHONE_DISPLAY,
    address: contact.address,
  };
  const words = doc.title.split(' ');
  const lastWord = words.pop();

  return (
    <div
      data-legal-page
      className="-mt-[104px] bg-redux-cream pt-[104px] font-redux-sans print:mt-0 print:bg-white print:pt-0 sm:-mt-[112px] sm:pt-[112px]"
    >
      <div className="mx-auto max-w-[1320px] px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 py-4 text-sm text-redux-ink-mute print:hidden">
          <Link href="/" className="rounded text-redux-ink-mute transition-colors hover:text-redux-crimson">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-redux-ink-soft">
            {doc.title}
          </span>
        </nav>

        <header className="mt-2 max-w-3xl sm:mt-4">
          <span className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest2 text-redux-crimson">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-redux-crimson" />
            Legal
          </span>
          <h1 className="mt-3 font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
            {words.join(' ')} <em className="italic text-redux-crimson">{lastWord}</em>
          </h1>
          <p className="mt-3 text-sm text-redux-ink-mute">Last updated: {LEGAL_LAST_UPDATED}</p>
          <p className="mt-5 max-w-[38rem] text-base leading-relaxed text-redux-ink-soft">{renderLegalText(doc.intro, values)}</p>
        </header>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 sm:mt-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-10">
          <LegalToc items={doc.sections.map((section) => ({ id: section.id, label: section.title }))} />

          <article
            data-legal-article
            className="rounded-3xl border border-stone-200/80 bg-white px-5 py-8 shadow-[0_20px_50px_-30px_rgba(28,25,23,0.25)] print:border-0 print:p-0 print:shadow-none sm:px-10 sm:py-12"
          >
            <div className="mx-auto flex max-w-[38rem] flex-col gap-12 text-base leading-[1.75] text-redux-ink-soft">
              {doc.sections.map((section, index) => (
                <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-[130px]">
                  <h2 id={`${section.id}-title`} className="flex gap-3 font-redux-display text-2xl font-medium leading-snug text-stone-900 sm:text-[1.7rem]">
                    <span className="text-redux-crimson">{index + 1}.</span>
                    <span>{section.title}</span>
                  </h2>
                  <div className="mt-4 flex flex-col gap-4">
                    {section.blocks.map((block, blockIndex) => (
                      <Block key={blockIndex} block={block} values={values} />
                    ))}
                  </div>
                </section>
              ))}

              <LegalContactCard contact={contact} />
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

function LegalContactCard({ contact }: { contact: SiteContact }) {
  const row = 'flex items-start gap-3';
  const icon = 'mt-1 flex-none text-redux-crimson';
  const showSecondPhone = contact.phoneTel.replace(/\D/g, '') !== GTY_SECOND_PHONE_TEL.replace(/\D/g, '');
  const link = 'font-semibold text-redux-ink underline decoration-redux-crimson/30 underline-offset-4 hover:text-redux-crimson';
  return (
    <aside aria-label="Contact us" data-testid="legal-contact-card" className="rounded-3xl border border-stone-200/80 bg-redux-cream p-6 sm:p-8">
      <p className="font-redux-display text-2xl font-medium text-stone-900">{LEGAL_COMPANY_NAME}</p>
      <ul className="mt-5 flex flex-col gap-3 text-[15px] leading-relaxed">
        <li className={row}>
          <MapPin size={18} aria-hidden="true" className={icon} />
          <span>{contact.address}</span>
        </li>
        <li className={row}>
          <Phone size={18} aria-hidden="true" className={icon} />
          <span>
            <a href={`tel:${contact.phoneTel}`} className={link}>
              {contact.phoneDisplay}
            </a>
            {showSecondPhone && (
              <>
                {' · '}
                <a href={`tel:${GTY_SECOND_PHONE_TEL}`} className={link}>
                  {GTY_SECOND_PHONE_DISPLAY}
                </a>
              </>
            )}
          </span>
        </li>
        <li className={row}>
          <Mail size={18} aria-hidden="true" className={icon} />
          <a href={`mailto:${contact.email}`} className={link}>
            {contact.email}
          </a>
        </li>
        <li className={row}>
          <MessageCircle size={18} aria-hidden="true" className={icon} />
          <a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className={link}>
            Message us on WhatsApp
          </a>
        </li>
      </ul>
    </aside>
  );
}
