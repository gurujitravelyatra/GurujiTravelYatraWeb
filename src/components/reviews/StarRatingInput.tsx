'use client';

import * as React from 'react';

import { REVIEW_RATING_WORDS } from '@/lib/review-form-rules';

const STAR_PATH = 'M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z';
const STAR_GOLD = '#F5B700';
const STAR_EMPTY = '#E7E0DD';

export interface StarRatingInputProps {
  value: number | null;
  onChange: (rating: number) => void;
  error?: string;
  /** Lets the form move focus here when the rating is missing. */
  inputRef?: React.Ref<HTMLInputElement>;
}

/**
 * Round 6, Part 1 — the 1-5 star choice. Five real radio buttons (so
 * keyboard arrows, screen readers and form semantics all work as usual),
 * each drawn as a large star with its word underneath. Each tap target is a
 * fifth of the row and at least 56px tall, so it is easy to hit at 360px.
 * Hovering (mouse only) previews the stars up to the pointer.
 */
export function StarRatingInput({ value, onChange, error, inputRef }: StarRatingInputProps) {
  const name = React.useId();
  const errorId = `${name}-error`;
  const [hover, setHover] = React.useState<number | null>(null);
  const shown = hover ?? value ?? 0;

  return (
    <fieldset className="mb-enquiry-17" aria-describedby={error ? errorId : undefined} aria-invalid={error ? true : undefined}>
      <legend className="mb-enquiry-7 block text-10 font-bold uppercase leading-[15px] tracking-th text-enquiry-muted">
        Your rating<span className="text-9 leading-[1.5] text-enquiry-red"> *</span>
      </legend>
      <div className="flex" onMouseLeave={() => setHover(null)}>
        {REVIEW_RATING_WORDS.map((word, index) => {
          const rating = index + 1;
          const lit = rating <= shown;
          return (
            <label
              key={word}
              onMouseEnter={() => setHover(rating)}
              className="group flex min-h-14 flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl py-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-enquiry-red"
            >
              <input
                ref={index === 0 ? inputRef : undefined}
                type="radio"
                name={name}
                value={rating}
                checked={value === rating}
                onChange={() => onChange(rating)}
                aria-label={`${rating} star${rating > 1 ? 's' : ''}, ${word}`}
                className="sr-only"
              />
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-11 w-11 transition-transform duration-150 group-active:scale-90 motion-reduce:transition-none min-[400px]:h-12 min-[400px]:w-12"
              >
                <path d={STAR_PATH} fill={lit ? STAR_GOLD : STAR_EMPTY} />
              </svg>
              <span
                aria-hidden="true"
                className={`text-center text-11 leading-[14px] ${value === rating ? 'font-bold text-enquiry-ink' : 'text-enquiry-muted'}`}
              >
                {word}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-enquiry-red">
          {error}
        </p>
      )}
    </fieldset>
  );
}
