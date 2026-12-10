/**
 * Round 9, Part 2 — the enquiry popup that opens by itself on tour pages.
 *
 * The two settings the owner may want to change live here and nowhere else.
 */

/** Turn the automatic popup on tour pages on or off. */
export const AUTO_ENQUIRY_ENABLED = true;

/** How long after the tour page loads the popup opens (milliseconds). */
export const AUTO_ENQUIRY_DELAY_MS = 6000;

/** While something blocks the popup (typing, photos open, tab hidden), look again this often. */
export const AUTO_ENQUIRY_RETRY_MS = 1000;

/**
 * One sessionStorage key for "this visitor has already seen an enquiry popup
 * in this browser session" — set when ANY enquiry or brochure popup opens
 * (automatically or from a button), so the automatic one never shows twice
 * and never after the visitor opened or submitted one themselves.
 */
export const ENQUIRY_POPUP_SEEN_KEY = 'gty:enquiry-popup-seen';

/** Storage can throw (private mode, disabled storage, quota): every access is wrapped. */
export function hasSeenEnquiryPopup(): boolean {
  try {
    return window.sessionStorage.getItem(ENQUIRY_POPUP_SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

export function markEnquiryPopupSeen(how: 'auto' | 'manual' | 'submitted'): void {
  try {
    window.sessionStorage.setItem(ENQUIRY_POPUP_SEEN_KEY, how);
  } catch {
    // Without storage the popup may show once per page instead of once per session. Acceptable.
  }
}

/** True while the visitor is typing in a field anywhere on the page. */
export function isTypingInField(doc: Document = document): boolean {
  const active = doc.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  if (active.isContentEditable) return true;
  return active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT';
}

/** True while another dialog (the all-photos view, the lightbox, any modal) is open. */
export function isOtherDialogOpen(doc: Document = document): boolean {
  return doc.querySelector('[role="dialog"][aria-modal="true"], [role="alertdialog"], dialog[open]') !== null;
}
