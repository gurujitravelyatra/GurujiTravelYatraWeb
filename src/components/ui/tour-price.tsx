/** U+2009 THIN SPACE — between the rupee sign and the digits ("₹ 20,800"). */
const THIN_SPACE = ' ';

export interface TourPriceProps {
  /** The formatted price from `formatCrmPrice` ("₹20,800", or "USD 1,200" for a non-INR price). */
  label: string;
  /** Size and colour only — the font, weight and tabular figures are fixed here. */
  className?: string;
}

/**
 * Round 4 (2026-11-18), Part 1a — the ONE way a tour card prints its price:
 * the marketing font (`font-marketing`) at 700 with tabular figures, the "₹"
 * in that same font followed by a thin space.
 *
 * `formatCrmPrice` keeps its canonical "₹20,800" form (it is shared with
 * pages and tests that are not cards); the thin space is presentation, so it
 * is added here. If the active marketing font ever lacks the ₹ glyph, the
 * browser takes it from the next family in the `--font-marketing` stack
 * (Plus Jakarta Sans, then the system UI font) — never a missing-glyph box.
 */
export function TourPrice({ label, className }: TourPriceProps) {
  const hasRupee = label.startsWith('₹');
  return (
    <span className={`font-marketing font-bold tabular-nums ${className ?? ''}`.trim()}>
      {hasRupee ? (
        <>
          <span>₹</span>
          {THIN_SPACE}
          {label.slice(1)}
        </>
      ) : (
        label
      )}
    </span>
  );
}
