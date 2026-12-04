import type { ReactNode } from 'react';

/**
 * Round 7, Part D: the section heading pattern (Emergent reference,
 * measured): a short red line and a small red uppercase eyebrow, the
 * heading, then one grey line. Our Playfair heading, as on the home page,
 * with the accent word passed in as `<em>`.
 */
export function SectionHeading({ eyebrow, title, sub, id, action }: { eyebrow: string; title: ReactNode; sub?: string; id: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-redux-crimson">
          <span aria-hidden="true" className="h-px w-6 flex-none bg-redux-crimson" />
          {eyebrow}
        </p>
        <h2 id={id} className="mt-3 font-redux-display text-3xl font-medium tracking-tight text-redux-ink sm:text-4xl lg:text-5xl">
          {title}
        </h2>
        {sub && <p className="mt-2 text-sm text-redux-ink-mute sm:text-base">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** The red italic accent word used in every heading (our existing rule). */
export function Accent({ children }: { children: ReactNode }) {
  return <em className="italic text-redux-crimson">{children}</em>;
}

/** A white section card: 24px corners and our soft shadow (brief). */
export const WHITE_CARD = 'rounded-3xl border border-stone-200/80 bg-white shadow-gty-soft';
