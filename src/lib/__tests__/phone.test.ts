import {
  callingCodeFromText,
  caretAfterDigits,
  formatNational,
  isValidE164Mobile,
  isValidEmail,
  isValidMobile,
  nationalDigits,
  normalizeEmail,
  splitE164,
  toE164,
} from '@/lib/phone';
import { leadSubmissionSchema } from '@/server/leads/lead-schema';

/** Round 10, section 8 — mobile and email rules shared by the forms and POST /api/leads. */

describe('mobile', () => {
  it('pastes "+91 98765-43210", "09876543210" and "919876543210" as the same number', () => {
    for (const pasted of ['+91 98765-43210', '09876543210', '919876543210', '98765 43210']) {
      expect(nationalDigits(pasted, '+91')).toBe('9876543210');
    }
    expect(callingCodeFromText('+91 98765-43210')).toBe('+91');
    expect(callingCodeFromText('+971 50 123 4567')).toBe('+971');
    expect(callingCodeFromText('98765')).toBeNull();
  });

  it('formats +91 as "98765 43210" and keeps the caret after the same digit', () => {
    expect(formatNational('9876543210', '+91')).toBe('98765 43210');
    expect(formatNational('98765', '+91')).toBe('98765');
    expect(formatNational('987654', '+91')).toBe('98765 4');
    // 6 digits before the caret → just after the "4" (index 7, past the space).
    expect(caretAfterDigits('98765 43210', 6)).toBe(7);
    expect(caretAfterDigits('98765 43210', 5)).toBe(5);
  });

  it('stores E.164 and validates +91 as 10 digits starting 6-9', () => {
    expect(toE164('+91', '9876543210')).toBe('+919876543210');
    expect(splitE164('+919876543210')).toEqual({ callingCode: '+91', digits: '9876543210' });
    expect(isValidMobile('+91', '9876543210')).toBe(true);
    expect(isValidMobile('+91', '5876543210')).toBe(false);
    expect(isValidMobile('+91', '987654321')).toBe(false);
    expect(isValidE164Mobile('+919876543210')).toBe(true);
    expect(isValidE164Mobile('+91 98765 43210')).toBe(false);
  });

  it("uses each other country's valid numbers (libphonenumber-js)", () => {
    expect(isValidMobile('+44', '7400123456')).toBe(true);
    expect(isValidMobile('+44', '74001')).toBe(false);
    expect(isValidMobile('+971', '501234567')).toBe(true);
    expect(isValidMobile('+1', '2015550123')).toBe(true);
  });
});

describe('email', () => {
  it('is lower-cased and trimmed, and needs one "@" and a domain with a dot', () => {
    expect(normalizeEmail('  Name@Gmail.COM ')).toBe('name@gmail.com');
    expect(isValidEmail('name@gmail.com')).toBe(true);
    expect(isValidEmail('name@gmail')).toBe(false);
    expect(isValidEmail('name@@gmail.com')).toBe(false);
    expect(isValidEmail('na me@gmail.com')).toBe(false);
    expect(isValidEmail('name@gmail.')).toBe(false);
  });
});

describe('POST /api/leads validates the same rules', () => {
  const base = {
    formType: 'enquiry',
    name: 'Asha Patel',
    consent: true,
    turnstileToken: 'token',
    sourcePageUrl: 'https://gurujitravelyatra.com/',
  } as const;

  it('stores the mobile as E.164 and the email lower-cased', () => {
    const parsed = leadSubmissionSchema.safeParse({ ...base, mobile: '+91 98765-43210', email: ' Asha@Gmail.com ' });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mobile).toBe('+919876543210');
      expect(parsed.data.email).toBe('asha@gmail.com');
    }
  });

  it('rejects an invalid Indian number and a malformed email with the form messages', () => {
    const phone = leadSubmissionSchema.safeParse({ ...base, mobile: '+911234567890' });
    expect(phone.success).toBe(false);
    if (!phone.success) expect(phone.error.issues[0].message).toBe('Enter a valid 10-digit mobile number');
    const email = leadSubmissionSchema.safeParse({ ...base, mobile: '+919876543210', email: 'asha@gmail' });
    expect(email.success).toBe(false);
    if (!email.success) expect(email.error.issues[0].message).toBe('Enter a valid email, like name@gmail.com');
  });
});
