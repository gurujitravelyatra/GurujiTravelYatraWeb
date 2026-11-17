'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';

/**
 * Round 4 (2026-11-18), global rule 4: every animation respects
 * prefers-reduced-motion. `reducedMotion="user"` makes every framer-motion
 * transform/layout animation on the site (reveals, the hero's masked lines,
 * the trip finder's sliding pill, ...) jump straight to its final state for a
 * visitor who asked for reduced motion. Nothing changes for anyone else.
 */
export function MotionPreferences({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
