import type { ReviewLinkProblem as Problem } from '@/lib/review-form-rules';

import { WhatsAppHelpButton } from './WhatsAppHelpButton';

const COPY: Record<Problem, { heading: string; body: string }> = {
  used: {
    heading: 'This review has already been sent',
    body: 'Thank you, we already have your review from this link. Each link can be used once. If you would like to change something, message us on WhatsApp.',
  },
  expired: {
    heading: 'This review link has expired',
    body: 'Review links work for 30 days. Message us on WhatsApp and we will send you a new one.',
  },
  revoked: {
    heading: 'This review link is not valid',
    body: 'This link is no longer active. If you were sent a newer link, please use that one, or message us on WhatsApp.',
  },
  not_found: {
    heading: 'This review link is not valid',
    body: 'Please check that the whole link was copied, or message us on WhatsApp and we will send it again.',
  },
  unavailable: {
    heading: 'We could not open your review form',
    body: 'Something went wrong on our side. Please try the link again in a few minutes, or message us on WhatsApp.',
  },
};

export interface ReviewLinkProblemProps {
  reason: Problem;
  whatsappUrl: string;
}

/** Round 6, Part 1 — the screen for a review link that cannot be used, one message per reason, with a WhatsApp button to the team. */
export function ReviewLinkProblem({ reason, whatsappUrl }: ReviewLinkProblemProps) {
  const copy = COPY[reason];
  return (
    <div data-testid="review-link-problem" data-reason={reason} className="rounded-22 border border-enquiry-line bg-enquiry-cream px-5 py-8 text-center sm:px-10 sm:py-12">
      <h1 className="font-redux-display text-[26px] font-medium leading-[1.2] text-enquiry-ink sm:text-[32px]">{copy.heading}</h1>
      <p className="mx-auto mt-3 max-w-[440px] text-15 leading-[1.6] text-enquiry-muted">{copy.body}</p>
      <div className="mt-6 flex justify-center">
        <WhatsAppHelpButton whatsappUrl={whatsappUrl} />
      </div>
    </div>
  );
}
