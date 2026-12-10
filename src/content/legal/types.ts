/**
 * Round 9, Part 4 — the shape of a legal page's text.
 *
 * Text may contain `{{key}}` tokens: company details (`companyName`,
 * `email`, `phone`, `secondPhone`, `address`, `website`, `jurisdiction`)
 * are filled from the CRM site settings, and the keys of
 * `LEGAL_PLACEHOLDERS` show "[TO BE CONFIRMED]" until the owner fills them.
 */
export type LegalBlock =
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: readonly string[] }
  | {
      kind: 'table';
      caption: string;
      head: readonly [string, string];
      rows: ReadonlyArray<readonly [string, string]>;
    }
  /** A short highlighted note inside a section. */
  | { kind: 'note'; text: string };

export interface LegalSection {
  /** Anchor id, e.g. "payments". */
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
}

export interface LegalDocument {
  /** Page title, e.g. "Privacy Policy". The last word is set in red italic. */
  title: string;
  path: string;
  /** One short paragraph under the heading. */
  intro: string;
  sections: readonly LegalSection[];
}
