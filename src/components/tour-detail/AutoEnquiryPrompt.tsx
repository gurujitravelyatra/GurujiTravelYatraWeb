'use client';

import { useEffect, useRef } from 'react';

import { useModal } from '@/components/modals/modal-context';
import {
  AUTO_ENQUIRY_DELAY_MS,
  AUTO_ENQUIRY_ENABLED,
  AUTO_ENQUIRY_RETRY_MS,
  hasSeenEnquiryPopup,
  isOtherDialogOpen,
  isTypingInField,
  markEnquiryPopupSeen,
} from '@/lib/auto-enquiry';

export interface AutoEnquiryPromptProps {
  tourName: string;
  tourSlug: string;
}

/**
 * Round 9, Part 2 — opens the same enquiry popup as "Plan This Trip", with
 * the "Enquiring about <tour>" chip filled in, about 6 seconds after a tour
 * page loads. Renders nothing.
 *
 * Rules (so it helps and does not annoy):
 *  - at most once per browser session, across all tour pages
 *    (`hasSeenEnquiryPopup`); never if the visitor already opened an enquiry
 *    or brochure popup themselves this session, or submitted one;
 *  - only while the tab is visible, no other dialog is open (all-photos view,
 *    lightbox, another popup) and the visitor is not typing in a field; when
 *    blocked at the 6 second mark it looks again every second;
 *  - leaving the page cancels it (unmount).
 * Closing (X, Esc, click outside) and focus return are the popup's own
 * behaviour (`ModalShell` / `ModalProvider`).
 */
export function AutoEnquiryPrompt({ tourName, tourSlug }: AutoEnquiryPromptProps) {
  const { modal, openEnquiry } = useModal();
  // Read inside the timer without re-arming it whenever the popup state changes.
  const modalOpenRef = useRef(modal !== null);
  const openRef = useRef(openEnquiry);
  useEffect(() => {
    modalOpenRef.current = modal !== null;
    openRef.current = openEnquiry;
  }, [modal, openEnquiry]);

  useEffect(() => {
    if (!AUTO_ENQUIRY_ENABLED || hasSeenEnquiryPopup()) return;

    let timer: number | undefined;
    const attempt = () => {
      timer = undefined;
      if (hasSeenEnquiryPopup()) return;
      const blocked =
        document.visibilityState !== 'visible' || modalOpenRef.current || isOtherDialogOpen() || isTypingInField();
      if (blocked) {
        timer = window.setTimeout(attempt, AUTO_ENQUIRY_RETRY_MS);
        return;
      }
      markEnquiryPopupSeen('auto');
      openRef.current({ label: 'Package', value: tourName, tourSlug });
    };

    timer = window.setTimeout(attempt, AUTO_ENQUIRY_DELAY_MS);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [tourName, tourSlug]);

  return null;
}
