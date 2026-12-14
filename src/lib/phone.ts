import { isValidPhoneNumber, type CountryCode } from 'libphonenumber-js/min';

import { CALLING_CODES, DEFAULT_CALLING_CODE } from './calling-codes';

/**
 * Round 10, section 8: the mobile and email rules, shared by every lead form
 * (popup, tour page, brochure, custom trip — all `LeadModal`) and by the
 * `POST /api/leads` route, so the browser and the server agree.
 *
 * The number is kept as national digits while typing (shown "98765 43210"
 * for +91) and sent as E.164: "+919876543210".
 */

export const INDIA_CODE = '+91';
export const MOBILE_ERROR = 'Enter a valid 10-digit mobile number';
export const MOBILE_ERROR_OTHER = 'Enter a valid mobile number for the selected country';
export const EMAIL_ERROR = 'Enter a valid email, like name@gmail.com';

const COUNTRY_BY_CODE: Record<string, CountryCode> = {
  '+91': 'IN',
  '+1': 'US',
  '+44': 'GB',
  '+971': 'AE',
  '+65': 'SG',
  '+61': 'AU',
  '+49': 'DE',
  '+33': 'FR',
};

/** Longest-first, so "+971" is not read as "+9…". */
const CODES_LONGEST_FIRST = [...CALLING_CODES].map((entry) => entry.code).sort((a, b) => b.length - a.length);

/**
 * Typed or pasted text → national digits for the selected code. Handles
 * "+91 98765-43210", "919876543210" and "09876543210" (all → "9876543210"):
 * drops a leading country code (with or without "+") when what remains is
 * still a full number, and a single trunk "0".
 */
export function nationalDigits(raw: string, callingCode: string = DEFAULT_CALLING_CODE): string {
  let digits = raw.replace(/\D/g, '');
  const codeDigits = callingCode.replace(/\D/g, '');
  const hadPlus = raw.trim().startsWith('+');
  if (callingCode === INDIA_CODE) {
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
    return digits.slice(0, 10);
  }
  if ((hadPlus || digits.length > 10) && digits.startsWith(codeDigits)) digits = digits.slice(codeDigits.length);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, 15);
}

/** A pasted "+44 20…" picks its own country when the code is one we list; otherwise `null`. */
export function callingCodeFromText(raw: string): string | null {
  const compact = raw.trim().replace(/[\s()-]/g, '');
  if (!compact.startsWith('+')) return null;
  return CODES_LONGEST_FIRST.find((code) => compact.startsWith(code)) ?? null;
}

/** "9876543210" → "98765 43210" for +91 (space after 5 digits); other countries as typed digits. */
export function formatNational(digits: string, callingCode: string = DEFAULT_CALLING_CODE): string {
  if (callingCode !== INDIA_CODE || digits.length <= 5) return digits;
  return `${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** Index in `formatted` just after its `digitCount`-th digit (for keeping the caret in place). */
export function caretAfterDigits(formatted: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted[index])) {
      seen += 1;
      if (seen === digitCount) return index + 1;
    }
  }
  return formatted.length;
}

export function toE164(callingCode: string, digits: string): string {
  return digits ? `${callingCode}${digits}` : '';
}

/** "+919876543210" → { callingCode: "+91", digits: "9876543210" }. Unknown codes fall back to +91. */
export function splitE164(value: string): { callingCode: string; digits: string } {
  const compact = value.trim().replace(/[\s-]/g, '');
  const code = CODES_LONGEST_FIRST.find((entry) => compact.startsWith(entry));
  if (code) return { callingCode: code, digits: compact.slice(code.length).replace(/\D/g, '') };
  return { callingCode: DEFAULT_CALLING_CODE, digits: nationalDigits(compact, DEFAULT_CALLING_CODE) };
}

/** +91: exactly 10 digits starting 6–9. Other listed countries: that country's valid number (libphonenumber-js, min metadata). */
export function isValidMobile(callingCode: string, digits: string): boolean {
  if (callingCode === INDIA_CODE) return /^[6-9]\d{9}$/.test(digits);
  const country = COUNTRY_BY_CODE[callingCode];
  if (!country || !/^\d{4,15}$/.test(digits)) return false;
  try {
    return isValidPhoneNumber(digits, country);
  } catch {
    return false;
  }
}

/** The full stored value: E.164 with a listed country code and a valid number. */
export function isValidE164Mobile(value: string): boolean {
  if (!/^\+\d{6,16}$/.test(value)) return false;
  const { callingCode, digits } = splitE164(value);
  return value.startsWith(callingCode) && isValidMobile(callingCode, digits);
}

export function mobileErrorFor(callingCode: string): string {
  return callingCode === INDIA_CODE ? MOBILE_ERROR : MOBILE_ERROR_OTHER;
}

/** Email as stored: trimmed and lower-case. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** One "@", something before it, and a domain with a dot (name@gmail.com); no spaces. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value);
}
