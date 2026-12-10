import type { Metadata } from 'next';

import { SiteShell } from '@/components/layout/SiteShell';
import { LegalDocumentPage } from '@/components/legal/LegalDocumentPage';
import { PRIVACY_POLICY } from '@/content/legal/privacy-policy';
import { resolveSiteContact } from '@/lib/site-contact';
import { getSite } from '@/server/crm/client';

export const metadata: Metadata = {
  title: PRIVACY_POLICY.title,
  description: 'How Guruji Travel Yatra collects, uses, shares and protects personal information from enquiries, bookings and this website.',
  alternates: { canonical: PRIVACY_POLICY.path },
};

/** Reads the CRM site settings (contact card), like every page built on `SiteShell` — see `src/app/page.tsx`. */
export const dynamic = 'force-dynamic';

/** Round 9, Part 4. Text: `src/content/legal/privacy-policy.ts`; facts still to confirm: `legal-placeholders.ts`. */
export default async function PrivacyPolicyPage() {
  const contact = resolveSiteContact((await getSite()).settings);
  return (
    <SiteShell activePath={PRIVACY_POLICY.path} pageLabel={PRIVACY_POLICY.title}>
      <LegalDocumentPage doc={PRIVACY_POLICY} contact={contact} />
    </SiteShell>
  );
}
