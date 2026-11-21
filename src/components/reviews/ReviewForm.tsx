'use client';

import * as React from 'react';
import Link from 'next/link';
import { Check, Loader2, Send } from 'lucide-react';

import { Field, joinClasses } from '@/components/modals/Field';
import { TurnstileWidget } from '@/components/modals/TurnstileWidget';
import {
  REVIEW_NAME_MAX,
  REVIEW_TEXT_MAX,
  REVIEW_TEXT_MIN,
  reviewTextLength,
  validateReviewFields,
  type ReviewFieldErrors,
  type ReviewLinkProblem as Problem,
} from '@/lib/review-form-rules';

import { PhotoPicker, type PickedPhoto } from './PhotoPicker';
import type { PreparedPhoto } from './prepare-photo';
import { ReviewLinkProblem } from './ReviewLinkProblem';
import { StarRatingInput } from './StarRatingInput';

/** The public half of the Turnstile pair (same as the enquiry popup). Unset: no widget, and a submit shows the security-check message. */
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** The enquiry popup's text box, plus 16px text on phones so iOS does not zoom into the field. */
const INPUT_CLASS = 'block w-full px-3.75 py-enquiry-field-y placeholder:text-enquiry-placeholder max-sm:text-16';

/** The enquiry popup's red pill submit button (`LeadModal`). */
const SUBMIT_CLASS =
  'flex w-full items-center justify-center gap-2.5 rounded-enquiry-btn bg-enquiry-red px-5.5 py-enquiry-btn-y text-15 font-bold leading-[19.5px] text-white [box-shadow:var(--shadow-enquiry-btn)] transition-[transform,box-shadow,background-color] duration-250 ease-gty hover:bg-enquiry-red-dark hover:[box-shadow:var(--shadow-enquiry-btn-hover)] hover:[transform:translateY(-3px)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-enquiry-red disabled:hover:[box-shadow:var(--shadow-enquiry-btn)] disabled:hover:[transform:none] motion-reduce:transition-none motion-reduce:hover:[transform:none]';

export interface ReviewFormProps {
  token: string;
  tourName: string;
  firstName: string;
  /** Pre-formatted by the CRM ("12–18 Nov 2026"); may be empty. */
  travelDates: string;
  whatsappUrl: string;
  /** Tests only: replaces the browser photo resize. */
  preparePhoto?: (file: File) => Promise<PreparedPhoto>;
}

type Outcome = { kind: 'form' } | { kind: 'sent' } | { kind: 'link-problem'; reason: Problem };

const FIELD_ORDER: Array<keyof ReviewFieldErrors> = ['rating', 'displayName', 'text', 'photos', 'consentToPublish', 'turnstileToken'];

/**
 * Round 6 (2026-11-21), Part 1 — the customer's review form on
 * /review/[token]. Stars (required), the name to show (prefilled with the
 * first name), the review (30-1500 characters, live counter), up to four
 * photos, the consent tick, the security check and "Send my review".
 *
 * Checks run in the browser first (`validateReviewFields`, the same rules
 * the submit route uses); the first problem gets focus. The button is
 * disabled while sending and a second submit is ignored. The form posts to
 * this site's own `POST /api/reviews` — never to the CRM directly.
 */
export function ReviewForm({ token, tourName, firstName, travelDates, whatsappUrl, preparePhoto }: ReviewFormProps) {
  const [rating, setRating] = React.useState<number | null>(null);
  const [displayName, setDisplayName] = React.useState(firstName);
  const [text, setText] = React.useState('');
  const [photos, setPhotos] = React.useState<PickedPhoto[]>([]);
  const [consent, setConsent] = React.useState(false);
  const [turnstileToken, setTurnstileToken] = React.useState('');
  const [turnstileKey, setTurnstileKey] = React.useState(0);
  const [errors, setErrors] = React.useState<ReviewFieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const [outcome, setOutcome] = React.useState<Outcome>({ kind: 'form' });
  const sendingRef = React.useRef(false);
  const resultHeadingRef = React.useRef<HTMLHeadingElement>(null);
  const ratingRef = React.useRef<HTMLInputElement>(null);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const consentRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (outcome.kind !== 'form') {
      window.scrollTo?.({ top: 0 });
      resultHeadingRef.current?.focus();
    }
  }, [outcome.kind]);

  const textLength = reviewTextLength(text);

  const focusFirstError = (found: ReviewFieldErrors) => {
    const first = FIELD_ORDER.find((name) => found[name]);
    const targets: Partial<Record<keyof ReviewFieldErrors, HTMLElement | null>> = {
      rating: ratingRef.current,
      displayName: nameRef.current,
      text: textRef.current,
      consentToPublish: consentRef.current,
    };
    if (first) targets[first]?.focus();
  };

  const clearError = (name: keyof ReviewFieldErrors) =>
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sendingRef.current) return;
    setFormError(null);

    const found = validateReviewFields({ rating, displayName, text, consent, turnstileToken });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstError(found);
      return;
    }

    const body = new FormData();
    body.set('token', token);
    body.set('displayName', displayName.trim());
    body.set('rating', String(rating));
    body.set('text', text.trim());
    body.set('consentToPublish', 'true');
    body.set('turnstileToken', turnstileToken);
    for (const photo of photos) body.append('photos', photo.file, photo.file.name);

    sendingRef.current = true;
    setSending(true);
    try {
      const response = await fetch('/api/reviews', { method: 'POST', body });
      const json = (await response.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string[]>; reason?: Problem };
      if (response.ok) {
        setOutcome({ kind: 'sent' });
        return;
      }
      if (response.status === 410) {
        setOutcome({ kind: 'link-problem', reason: json.reason ?? 'not_found' });
        return;
      }
      const serverFields: ReviewFieldErrors = {};
      for (const [name, messages] of Object.entries(json.fields ?? {})) {
        if (messages?.[0]) serverFields[name as keyof ReviewFieldErrors] = messages[0];
      }
      setErrors(serverFields);
      setFormError(json.error ?? 'We could not send your review just now. Please try again.');
      focusFirstError(serverFields);
    } catch {
      setFormError('We could not reach our server. Please check your connection and try again.');
    } finally {
      // A security-check token works once: get a fresh one for the next try.
      setTurnstileToken('');
      setTurnstileKey((key) => key + 1);
      sendingRef.current = false;
      setSending(false);
    }
  };

  if (outcome.kind === 'sent') {
    return (
      <div data-testid="review-sent" className="rounded-22 border border-enquiry-line bg-enquiry-cream px-5 py-10 text-center sm:px-10 sm:py-14">
        <span aria-hidden="true" className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <Check size={30} />
        </span>
        <h1 ref={resultHeadingRef} tabIndex={-1} className="mt-5 font-redux-display text-[28px] font-medium leading-[1.2] text-enquiry-ink outline-none sm:text-[34px]">
          Thank you!
        </h1>
        <p className="mx-auto mt-3 max-w-[420px] text-15 leading-[1.6] text-enquiry-muted">Your review will appear after a quick check.</p>
        <Link
          href="/"
          className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full border border-stone-300 bg-white px-6 py-3 text-15 font-bold text-enquiry-ink outline-none transition-colors hover:border-enquiry-red hover:text-enquiry-red focus-visible:ring-2 focus-visible:ring-enquiry-red"
        >
          Back to the home page
        </Link>
      </div>
    );
  }

  if (outcome.kind === 'link-problem') {
    return <ReviewLinkProblem reason={outcome.reason} whatsappUrl={whatsappUrl} />;
  }

  return (
    <div className="rounded-22 border border-enquiry-line bg-enquiry-cream px-4 py-6 sm:px-8 sm:py-9">
      <div className="mb-enquiry-22 border-b border-enquiry-line pb-enquiry-17">
        <h1 className="font-redux-display text-[24px] font-medium leading-[1.25] text-enquiry-ink sm:text-[30px]">
          How was your {tourName} trip, {firstName}?
        </h1>
        {travelDates && <p className="mt-1.5 text-13 text-enquiry-muted">{travelDates}</p>}
      </div>

      <form onSubmit={onSubmit} noValidate aria-label="Your review" className="block">
        <StarRatingInput
          value={rating}
          onChange={(value) => {
            setRating(value);
            clearError('rating');
          }}
          error={errors.rating}
          inputRef={ratingRef}
        />

        <Field label="Name to show with your review" htmlFor="review-display-name" error={errors.displayName} required>
          <input
            ref={nameRef}
            id="review-display-name"
            name="displayName"
            type="text"
            autoComplete="given-name"
            maxLength={REVIEW_NAME_MAX + 10}
            value={displayName}
            aria-invalid={errors.displayName ? true : undefined}
            onChange={(event) => {
              setDisplayName(event.target.value);
              clearError('displayName');
            }}
            className={INPUT_CLASS}
          />
        </Field>

        <Field label="Your review" htmlFor="review-text" error={errors.text} required className="mb-1!">
          <textarea
            ref={textRef}
            id="review-text"
            name="text"
            rows={6}
            value={text}
            placeholder="What did you enjoy most? How were the stays, the food and the people looking after you?"
            aria-invalid={errors.text ? true : undefined}
            onChange={(event) => {
              setText(event.target.value);
              clearError('text');
            }}
            className={joinClasses(INPUT_CLASS, 'min-h-36 resize-y')}
          />
        </Field>
        <p
          data-testid="review-text-counter"
          aria-live="polite"
          className={joinClasses('mb-enquiry-17 text-right text-11 tabular-nums', textLength > REVIEW_TEXT_MAX ? 'text-enquiry-red' : 'text-enquiry-muted')}
        >
          {textLength < REVIEW_TEXT_MIN ? `${textLength} / ${REVIEW_TEXT_MAX} · at least ${REVIEW_TEXT_MIN}` : `${textLength} / ${REVIEW_TEXT_MAX}`}
        </p>

        <PhotoPicker
          photos={photos}
          onChange={(next) => {
            setPhotos(next);
            clearError('photos');
          }}
          error={errors.photos}
          prepare={preparePhoto}
        />

        <div className="mb-enquiry-17">
          <label className="flex cursor-pointer items-start gap-3 text-13 leading-[19.5px] text-enquiry-ink">
            <input
              ref={consentRef}
              type="checkbox"
              name="consentToPublish"
              checked={consent}
              aria-invalid={errors.consentToPublish ? true : undefined}
              aria-describedby={errors.consentToPublish ? 'review-consent-error' : undefined}
              onChange={(event) => {
                setConsent(event.target.checked);
                clearError('consentToPublish');
              }}
              className="mt-0.5 h-5 w-5 flex-none cursor-pointer rounded border-enquiry-line accent-enquiry-red"
            />
            <span>
              I agree that Guruji Travel Yatra may show my review, name and photos on its website and social media.
              <span className="text-enquiry-red"> *</span>
            </span>
          </label>
          {errors.consentToPublish && (
            <p id="review-consent-error" role="alert" className="mt-1.5 text-xs text-enquiry-red">
              {errors.consentToPublish}
            </p>
          )}
        </div>

        {TURNSTILE_SITE_KEY && (
          <div className="flex justify-center">
            <TurnstileWidget
              key={turnstileKey}
              siteKey={TURNSTILE_SITE_KEY}
              onVerify={(value) => {
                setTurnstileToken(value);
                clearError('turnstileToken');
              }}
              onExpire={() => setTurnstileToken('')}
            />
          </div>
        )}
        {errors.turnstileToken && (
          <p role="alert" className="mb-enquiry-17 text-center text-xs text-enquiry-red">
            {errors.turnstileToken}
          </p>
        )}

        {formError && (
          <p role="alert" data-testid="review-form-error" className="mb-enquiry-17 rounded-2xl border border-enquiry-red/30 bg-enquiry-red/10 p-3 text-13 text-enquiry-red">
            {formError}
          </p>
        )}

        <button type="submit" disabled={sending} aria-busy={sending || undefined} className={SUBMIT_CLASS}>
          {sending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              Send my review
              <Send size={16} aria-hidden="true" />
            </>
          )}
        </button>
        <p className="mt-enquiry-12 text-center text-11 leading-[16px] text-enquiry-note">Your review is checked by our team before it appears on the website.</p>
      </form>
    </div>
  );
}
