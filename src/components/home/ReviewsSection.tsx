'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

import { avatarColourFor, clampRating, initialOf, type Review } from '@/lib/reviews';
import { Reveal } from './Reveal';
import { RAIL_ARROW_CLASS, useHorizontalRail } from './useHorizontalRail';

export interface ReviewsSectionProps {
  reviews: Review[];
}

const STAR_PATH = 'M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z';
const STAR_GOLD = '#F5B700';
const STAR_GREY = '#E0E0E0';

/** Five SVG stars (not emoji — those draw differently on every phone), gold for the rating. */
function Stars({ rating }: { rating: number }) {
  const value = clampRating(rating);
  return (
    <span role="img" aria-label={`Rated ${value} out of 5`} className="flex flex-none gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="block">
          <path d={STAR_PATH} fill={star <= value ? STAR_GOLD : STAR_GREY} />
        </svg>
      ))}
    </span>
  );
}

/** The reviewer's initial on a colour picked from the name (always the same colour for the same name). */
function Avatar({ review }: { review: Review }) {
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: avatarColourFor(review.name) }}
      className="grid h-[38px] w-[38px] flex-none place-items-center rounded-full text-base font-bold leading-none text-white"
    >
      {initialOf(review.name, review.initial)}
    </span>
  );
}

function ReviewerRow({ review, nameId }: { review: Review; nameId?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 py-2">
      <Avatar review={review} />
      <div className="min-w-0">
        <p id={nameId} className="truncate text-base font-normal leading-5 text-black">
          {review.name}
        </p>
        <p className="truncate text-sm leading-5 text-[#AAAAAA]">{review.tripName}</p>
      </div>
    </div>
  );
}

function photoAlt(review: Review): string {
  return `Photo from ${review.name}'s ${review.tripName} trip`;
}

/** The 163px picture slot: the trip photo, or — never a tour or stock image — a cream block with a large red quotation mark. */
function ReviewPhoto({ review, className }: { review: Review; className: string }) {
  const [first] = review.photos;
  if (first) {
    // A plain <img>: approved review photos live on the CRM's media host, which has no next/image remote pattern of its own.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={first} alt={photoAlt(review)} loading="lazy" decoding="async" draggable={false} className={`object-cover ${className}`} />;
  }
  return (
    <div aria-hidden="true" data-testid="review-no-photo" className={`grid place-items-center bg-redux-cream ${className}`}>
      <span className="select-none font-redux-display text-[96px] leading-none text-redux-crimson">&ldquo;</span>
    </div>
  );
}

/** Review text cut to four lines; "Read more..." only appears when the text really is cut off. */
function ClampedText({ review, onMore }: { review: Review; onMore: () => void }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [clamped, setClamped] = useState(false);

  useEffect(() => {
    const element = textRef.current;
    if (!element) return;
    const check = () => setClamped(element.scrollHeight > element.clientHeight + 1);
    if (typeof ResizeObserver === 'undefined') {
      const frame = requestAnimationFrame(check);
      return () => cancelAnimationFrame(frame);
    }
    // Fires once straight away, then again whenever the card's width or the font changes the line count.
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [review.text]);

  return (
    <>
      <p ref={textRef} data-testid="review-text" className="mt-2 line-clamp-4 text-sm leading-5 text-black">
        {review.text}
      </p>
      {clamped && (
        <button
          type="button"
          onClick={onMore}
          className="self-start rounded text-sm leading-5 text-[#AAAAAA] outline-none hover:text-stone-600 focus-visible:ring-2 focus-visible:ring-redux-crimson"
        >
          Read more...<span className="sr-only"> of {review.name}&apos;s review</span>
        </button>
      )}
    </>
  );
}

/**
 * The full review in a small modal: a native `<dialog>` opened with
 * `showModal()`, so the page behind is inert, focus stays inside and Esc
 * closes it; a click on the dimmed backdrop (outside the box) closes it too.
 * Focus goes back to the "Read more..." button that opened it.
 */
function ReviewDialog({ review, onClose }: { review: Review; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    return () => opener?.focus?.();
  }, []);

  const close = () => {
    const dialog = dialogRef.current;
    if (dialog?.open && typeof dialog.close === 'function') dialog.close();
    else onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={nameId}
      data-testid="review-dialog"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto max-h-[90dvh] w-[min(92vw,480px)] overflow-y-auto rounded-[20px] bg-white p-0 font-marketing text-black shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] backdrop:bg-black/55"
    >
      <div className="relative">
        <ReviewPhoto review={review} className="h-[220px] w-full rounded-t-[20px]" />
        <button
          type="button"
          onClick={close}
          aria-label="Close review"
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-stone-900 shadow outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-redux-crimson"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="px-5 pb-4 pt-4">
        <Stars rating={review.rating} />
        <p className="mt-3 whitespace-pre-line text-[15px] leading-6 text-black">{review.text}</p>
        {review.photos.length > 1 && (
          <ul aria-label="More photos" className="mt-4 grid grid-cols-3 gap-2">
            {review.photos.slice(1).map((photo, index) => (
              <li key={photo}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo}
                  alt={`${photoAlt(review)}, ${index + 2} of ${review.photos.length}`}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full rounded-xl object-cover"
                />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 border-t border-stone-100 pt-1">
          <ReviewerRow review={review} nameId={nameId} />
        </div>
      </div>
    </dialog>
  );
}

/**
 * Round 5 (2026-11-21), Part 6 — "Reviews", between the postcards and the
 * WhatsApp card on the home page. Sizes are the reference's: 257 x 360px
 * cards, radius 20px, its two-layer shadow, a 163px photo, 8px 12px body,
 * 16px stars, 14px/20px text cut to four lines, a 38px avatar with the name
 * (16px/20px) and trip (14px/20px, #AAAAAA). The row scrolls sideways with a
 * 24px gap and 16px of padding around it so the shadows are not cut; it snaps
 * on mobile (about 1.3 cards in view), and on desktop has the same previous /
 * next arrows, keyboard and drag as the tour rows (`useHorizontalRail`).
 *
 * Everything is in the marketing font (Google Sans). Cards rise in with a
 * small stagger as the section scrolls into view (`Reveal`; reduced motion
 * shows them in place). Renders nothing for an empty list.
 *
 * "View All" (reference header) is left out until a /reviews page exists.
 */
export function ReviewsSection({ reviews }: ReviewsSectionProps) {
  const [openReview, setOpenReview] = useState<Review | null>(null);
  const { edges, scrollByView, rowProps } = useHorizontalRail<HTMLUListElement>([reviews]);

  if (reviews.length === 0) return null;

  return (
    <section data-testid="section-reviews" aria-labelledby="reviews-heading" className="bg-white px-4 pt-16 font-marketing sm:px-6 sm:pt-24 lg:px-8">
      <div className="mx-auto max-w-[1320px]">
        <div className="flex items-center justify-between gap-4 pb-4">
          <h2 id="reviews-heading" className="text-xl font-bold leading-7 text-black md:text-2xl md:leading-8">
            Reviews
          </h2>
          {edges.overflow && (
            <span className="hidden items-center gap-2 md:flex">
              <button type="button" aria-label="Previous reviews" disabled={edges.atStart} onClick={() => scrollByView(-1)} className={RAIL_ARROW_CLASS}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next reviews" disabled={edges.atEnd} onClick={() => scrollByView(1)} className={RAIL_ARROW_CLASS}>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </span>
          )}
        </div>

        <ul
          {...rowProps}
          role="list"
          aria-label="Customer reviews"
          data-testid="reviews-row"
          className="no-scrollbar -mx-4 flex list-none gap-6 overflow-x-auto overscroll-x-contain scroll-px-4 p-4 outline-none [-webkit-overflow-scrolling:touch] focus-visible:ring-2 focus-visible:ring-redux-crimson/40 data-[dragging]:cursor-grabbing data-[dragging]:select-none max-md:snap-x max-md:snap-mandatory sm:-mx-6 sm:scroll-px-6 sm:px-6"
        >
          {reviews.map((review, index) => (
            <li key={review.id} className="flex-none snap-start">
              <Reveal delay={Math.min(index, 5) * 0.08}>
                <article
                  data-testid="review-card"
                  className="flex h-[360px] w-[257px] flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_3px_8px_2px_rgba(0,0,0,0.10),0_8px_10px_-6px_rgba(0,0,0,0.10)]"
                >
                  <ReviewPhoto review={review} className="h-[163px] w-full flex-none rounded-t-[20px]" />
                  <div className="flex min-h-0 flex-1 flex-col px-3 py-2">
                    <Stars rating={review.rating} />
                    <ClampedText review={review} onMore={() => setOpenReview(review)} />
                    <div className="mt-auto">
                      <ReviewerRow review={review} />
                    </div>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      {openReview && <ReviewDialog review={openReview} onClose={() => setOpenReview(null)} />}
    </section>
  );
}
