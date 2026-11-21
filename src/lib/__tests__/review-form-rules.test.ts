import {
  REVIEW_MESSAGES,
  acceptedPhotoType,
  isPlausibleReviewToken,
  reviewTextLength,
  validateReviewFields,
  type ReviewFieldValues,
} from '../review-form-rules';

/** Round 6, Part 4 — the review rules the form and the submit route share. */

const valid: ReviewFieldValues = {
  rating: 4,
  displayName: 'Te',
  text: 'x'.repeat(30),
  consent: true,
  turnstileToken: 'token',
};

describe('review form rules', () => {
  it('accepts the exact boundaries: 2 and 40 name characters, 30 and 1500 review characters', () => {
    expect(validateReviewFields(valid)).toEqual({});
    expect(validateReviewFields({ ...valid, displayName: 'x'.repeat(40), text: 'x'.repeat(1500) })).toEqual({});
  });

  it('rejects just outside them, with the right message', () => {
    expect(validateReviewFields({ ...valid, displayName: 'x'.repeat(41) }).displayName).toBe(REVIEW_MESSAGES.displayNameLength);
    expect(validateReviewFields({ ...valid, text: 'x'.repeat(29) }).text).toBe(REVIEW_MESSAGES.textShort);
    expect(validateReviewFields({ ...valid, text: 'x'.repeat(1501) }).text).toBe(REVIEW_MESSAGES.textLong);
    expect(validateReviewFields({ ...valid, rating: 0 }).rating).toBe(REVIEW_MESSAGES.rating);
    expect(validateReviewFields({ ...valid, rating: 3.5 }).rating).toBe(REVIEW_MESSAGES.rating);
  });

  it('does not count surrounding spaces, so 29 letters padded with spaces is still too short', () => {
    expect(reviewTextLength(`   ${'x'.repeat(29)}   `)).toBe(29);
    expect(validateReviewFields({ ...valid, text: `   ${'x'.repeat(29)}   ` }).text).toBe(REVIEW_MESSAGES.textShort);
    expect(validateReviewFields({ ...valid, displayName: '   ' }).displayName).toBe(REVIEW_MESSAGES.displayNameRequired);
  });

  it('counts an emoji or a Devanagari letter as one character, not two', () => {
    expect(reviewTextLength('🙏')).toBe(1);
    expect(reviewTextLength('राम')).toBe(3);
  });

  it('requires the consent tick and the security check', () => {
    expect(validateReviewFields({ ...valid, consent: false }).consentToPublish).toBe(REVIEW_MESSAGES.consent);
    expect(validateReviewFields({ ...valid, turnstileToken: '' }).turnstileToken).toBe(REVIEW_MESSAGES.turnstile);
  });

  it('knows the photo types by type, or by extension when the phone gives none', () => {
    expect(acceptedPhotoType({ type: 'image/webp', name: 'a.webp' })).toBe('image/webp');
    expect(acceptedPhotoType({ type: '', name: 'a.HEIC' })).toBe('image/heic');
    expect(acceptedPhotoType({ type: 'application/octet-stream', name: 'a.jpeg' })).toBe('image/jpeg');
    expect(acceptedPhotoType({ type: 'image/gif', name: 'a.gif' })).toBeNull();
    expect(acceptedPhotoType({ type: 'application/pdf', name: 'a.jpg' })).toBeNull();
  });

  it('only sends token-shaped strings to the CRM', () => {
    expect(isPlausibleReviewToken('abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG')).toBe(true);
    expect(isPlausibleReviewToken('short')).toBe(false);
    expect(isPlausibleReviewToken('has spaces in it and is long enough')).toBe(false);
    expect(isPlausibleReviewToken('../../etc/passwd-and-more-chars')).toBe(false);
  });
});
