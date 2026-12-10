import type { Metadata } from 'next';

import { SiteShell } from '@/components/layout/SiteShell';
import { LegalDocumentPage } from '@/components/legal/LegalDocumentPage';
import { TERMS_AND_CONDITIONS } from '@/content/legal/terms-and-conditions';
import { resolveSiteContact } from '@/lib/site-contact';
import { getSite } from '@/server/crm/client';

export const metadata: Metadata = {
  title: TERMS_AND_CONDITIONS.title,
  description: 'Booking, payment, cancellation, refund and travel terms for tours with Guruji Travel Yatra.',
  alternates: { canonical: TERMS_AND_CONDITIONS.path },
};

/** Reads the CRM site settings (contact card), like every page built on `SiteShell` — see `src/app/page.tsx`. */
export const dynamic = 'force-dynamic';

/** Round 9, Part 4. Text: `src/content/legal/terms-and-conditions.ts`; facts still to confirm: `legal-placeholders.ts`. */
export default async function TermsAndConditionsPage() {
  const contact = resolveSiteContact((await getSite()).settings);
  return (
    <SiteShell activePath={TERMS_AND_CONDITIONS.path} pageLabel={TERMS_AND_CONDITIONS.title}>
      <LegalDocumentPage doc={TERMS_AND_CONDITIONS} contact={contact} />
    </SiteShell>
  );
}
