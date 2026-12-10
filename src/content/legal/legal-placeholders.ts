/**
 * Round 9, Part 4 — LEGAL PLACEHOLDERS.
 *
 * Facts the Terms & Conditions and Privacy Policy need that only the owner
 * can confirm. Each `null` shows as "[TO BE CONFIRMED]" on the page, so a
 * missing fact is visible, never guessed. Fill a value in here (plain text,
 * as it should read in a sentence) and the pages pick it up.
 *
 * Everything else on the pages (company name, address, phones, email,
 * WhatsApp) comes from the CRM site settings, with `@/lib/gty-contact` as
 * the fallback.
 */
export const LEGAL_LAST_UPDATED = '10 December 2026';

export const LEGAL_PLACEHOLDERS = {
  /** Registered name of the business behind the brand, e.g. "Guruji Travel Yatra" or "XYZ Travels LLP". */
  legalEntityName: null as string | null,
  /** Sole proprietorship / partnership / LLP / private limited company. */
  legalEntityType: null as string | null,
  gstin: null as string | null,
  /** Amount paid to confirm a booking, e.g. "₹5,000 per person" or "25% of the package price". */
  bookingDeposit: null as string | null,
  /** When the balance is due, e.g. "30 days before departure". */
  balanceDueBy: null as string | null,
  /** e.g. "UPI, bank transfer (NEFT / IMPS / RTGS) and cash at our office". */
  paymentModes: null as string | null,
  /** e.g. "within 15 working days of the cancellation being confirmed". */
  refundTimeline: null as string | null,
  /** How date changes by the traveller work, e.g. "one free change up to 21 days before departure, subject to availability". */
  reschedulingRules: null as string | null,
  /** Age rules, e.g. child prices and ages, minimum / maximum age for certain trips. */
  ageLimits: null as string | null,
  /** Below this many confirmed travellers a group departure may be cancelled, e.g. "15 travellers". */
  minimumGroupSize: null as string | null,
  /** Name of the Grievance Officer. */
  grievanceOfficerName: null as string | null,
  /** How fast grievances are answered, e.g. "within 7 days". */
  grievanceResponseTime: null as string | null,
  /** How long enquiries that never became bookings are kept, e.g. "2 years". */
  enquiryRetention: null as string | null,
};

export type LegalPlaceholderKey = keyof typeof LEGAL_PLACEHOLDERS;

/**
 * Cancellation charges by days before departure: [period, charge]. Empty
 * shows one "[TO BE CONFIRMED]" row. Example row: ["45 days or more", "10% of the package price"].
 */
export const CANCELLATION_DOMESTIC: ReadonlyArray<readonly [string, string]> = [];
export const CANCELLATION_INTERNATIONAL: ReadonlyArray<readonly [string, string]> = [];

/** The text shown wherever a fact above is still missing. */
export const TO_BE_CONFIRMED = '[TO BE CONFIRMED]';
