/**
 * GTY's real, confirmed contact details — the single source of truth.
 *
 * These facts were previously re-typed in four components (`Footer`,
 * `BottomContactStrip`, `MobileActionBar`, `InstagramStrip`), which is how the
 * site ended up showing a WhatsApp link on mobile but not on desktop, and an
 * invented Instagram handle in one place while the Footer's icon pointed at
 * `#`. Anything here is real; anything not confirmed does NOT belong in this
 * file (see `TODO(social-links)` in `Footer.tsx` for the handles that are
 * still unknown).
 */
export const GTY_PHONE_TEL = '+919099957658';
export const GTY_PHONE_DISPLAY = '+91 90999 57658';
export const GTY_WHATSAPP_URL = 'https://wa.me/919099957658';
export const GTY_EMAIL = 'info@gurujitravelyatra.com';
export const GTY_ADDRESS = 'Ahmedabad, Gujarat, India';

/** Confirmed by the business — no underscores (an earlier build invented `guruji_travel_yatra`). */
export const GTY_INSTAGRAM_HANDLE = 'gurujitravelyatra';
export const GTY_INSTAGRAM_URL = `https://www.instagram.com/${GTY_INSTAGRAM_HANDLE}/`;

/**
 * Round 5 (2026-11-21), Part 3 — given by the owner. The CRM site settings
 * have no Facebook field (only `instagramUrl`), so this constant is the only
 * source; read a CRM field first if one is added.
 */
export const GTY_FACEBOOK_URL = 'https://www.facebook.com/gurujitravelyatra/';

/**
 * Round 4 (2026-11-18), Part 7b — the footer's SECOND phone number, given by
 * the owner. A constant for now (the CRM site settings have one phone field,
 * which keeps feeding the first number); move it to a CRM field if one is added.
 */
export const GTY_SECOND_PHONE_TEL = '+919157249840';
export const GTY_SECOND_PHONE_DISPLAY = '+91 91572 49840';
