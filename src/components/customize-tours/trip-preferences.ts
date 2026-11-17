/**
 * Round 4 (2026-11-18), Part 10b — the custom trip builder's "Additional
 * Preferences" chips, which used to be disabled ("coming soon").
 *
 * The enquiry route's schema is NOT changed: the `custom-trip` payload has
 * no field for these, so they are folded into its existing free-text `notes`
 * as a readable list (the server already folds `notes` into the CRM
 * message, the same way it folds in the city).
 */
export const PREFERENCE_KEYS = ['Hotel type', 'Food preference', 'Vehicle type'] as const;

export type PreferenceKey = (typeof PREFERENCE_KEYS)[number];

/** A key is present once its chip is selected; its value is the visitor's optional detail ('' = no detail typed). */
export type TripPreferences = Partial<Record<PreferenceKey, string>>;

/** Per-preference detail cap — three of these plus the 500-character special requests stay far below the schema's 2000. */
export const PREFERENCE_DETAIL_MAX_LENGTH = 80;

/**
 * The text sent as `notes`:
 *
 *   Additional preferences:
 *   - Hotel type: 3-star near the temple
 *   - Vehicle type
 *
 *   <special requests>
 *
 * `undefined` when there is nothing to send at all.
 */
export function composeTripNotes(preferences: TripPreferences, specialRequests: string): string | undefined {
  const lines = PREFERENCE_KEYS.filter((key) => preferences[key] !== undefined).map((key) => {
    const detail = preferences[key]?.trim();
    return detail ? `- ${key}: ${detail}` : `- ${key}`;
  });
  const parts = [lines.length > 0 ? `Additional preferences:\n${lines.join('\n')}` : '', specialRequests.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join('\n\n') : undefined;
}
