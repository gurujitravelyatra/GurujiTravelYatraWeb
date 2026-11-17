'use client';

import { cn } from '@/lib/utils';

import { StepHeader } from './StepHeader';
import { SPECIAL_REQUESTS_MAX_LENGTH } from './trip-constants';
import { PREFERENCE_DETAIL_MAX_LENGTH, type PreferenceKey, type TripPreferences } from './trip-preferences';

export interface AdditionalPreferencesStepProps {
  notes: string;
  onChangeNotes: (notes: string) => void;
  preferences: TripPreferences;
  onTogglePreference: (key: PreferenceKey) => void;
  onChangePreference: (key: PreferenceKey, detail: string) => void;
}

const CHIPS: ReadonlyArray<{ key: PreferenceKey; label: string; path: React.ReactNode }> = [
  {
    key: 'Hotel type',
    label: 'Hotel Type',
    path: <path d="M4 3h9v18H4V3zm11 6h5v12h-5V9zM6 6v2h2V6H6zm3 0v2h2V6H9zm-3 4v2h2v-2H6zm3 0v2h2v-2H9zm-3 4v2h2v-2H6zm3 0v2h2v-2H9z" />,
  },
  {
    key: 'Food preference',
    label: 'Food Preference',
    path: <path d="M8 3v7a3 3 0 0 0 2 2.8V21h2V12.8A3 3 0 0 0 14 10V3h-1.4v6h-1.2V3H10v6H8.8V3H8zm8 0c-1.4 1.3-2 3.4-2 5.6 0 1.9.7 3.2 2 3.7V21h1.6V3H16z" />,
  },
  {
    key: 'Vehicle type',
    label: 'Vehicle Type',
    path: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8h-2v3h-2v-3H6v3H4v-3H2V6h2zm2 1v4h12V7H6zm0 6.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm12 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z" />,
  },
];

/**
 * Export lines 650-662 ("Additional Preferences (Optional)").
 *
 * Round 4 (2026-11-18), Part 10b: the chips WORK now (they were disabled,
 * "coming soon"). Selecting one marks that preference and opens a short
 * optional text field for the detail — free text rather than a list of
 * hotel classes / cuisines / vehicles, because no such option list exists
 * in any approved source and inventing one is not allowed. Selected
 * preferences travel with "Get My Custom Quote" inside the existing `notes`
 * text as a readable list (`composeTripNotes`); the enquiry schema is
 * unchanged.
 *
 * The fourth chip, "Special Requests", is removed: it duplicated the special
 * requests box right below it, which was already real.
 */
export function AdditionalPreferencesStep({
  notes,
  onChangeNotes,
  preferences,
  onTogglePreference,
  onChangePreference,
}: AdditionalPreferencesStepProps) {
  const selected = CHIPS.filter(({ key }) => preferences[key] !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <StepHeader step={4} title="Additional Preferences (Optional)" subtitle="Tell us more to make your trip truly yours." />

      <div role="group" aria-label="Additional preferences" className="flex flex-wrap gap-[11px]">
        {CHIPS.map(({ key, label, path }) => {
          const isOn = preferences[key] !== undefined;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isOn}
              onClick={() => onTogglePreference(key)}
              className={cn(
                'inline-flex items-center gap-2 rounded-pill border px-[14px] py-[9px] text-13 font-semibold transition-colors duration-gty-fast ease-gty focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gty-primary focus-visible:ring-offset-2',
                isOn
                  ? 'border-gty-primary bg-gty-primary text-gty-white'
                  : 'border-gty-border-3 text-gty-ink-soft hover:border-gty-primary hover:text-gty-primary'
              )}
            >
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="currentColor"
                aria-hidden="true"
                className={cn('flex-none', isOn ? 'text-gty-white' : 'text-gty-primary')}
              >
                {path}
              </svg>
              {label}
            </button>
          );
        })}
      </div>

      {selected.length > 0 && (
        <div className="grid gap-3 640:grid-cols-2">
          {selected.map(({ key, label }) => {
            const id = `ct-pref-${key.replace(/\s+/g, '-').toLowerCase()}`;
            return (
              <div key={key} className="flex flex-col gap-2">
                <label htmlFor={id} className="text-13 font-semibold text-gty-ink-soft">
                  {label} <span className="font-normal text-gty-subtle">(optional detail)</span>
                </label>
                <input
                  id={id}
                  type="text"
                  value={preferences[key] ?? ''}
                  maxLength={PREFERENCE_DETAIL_MAX_LENGTH}
                  onChange={(event) => onChangePreference(key, event.target.value)}
                  placeholder="Tell us what you prefer"
                  className="w-full rounded-11 border border-gty-border-2 bg-gty-white px-[13px] py-[11px] text-13-5 text-gty-ink outline-none placeholder:text-gty-placeholder focus-visible:ring-2 focus-visible:ring-gty-primary"
                />
              </div>
            );
          })}
        </div>
      )}

      <div className="relative rounded-12 border border-gty-border-2 bg-gty-surface-2">
        <label htmlFor="ct-special-requests" className="sr-only">
          Any special requests?
        </label>
        <textarea
          id="ct-special-requests"
          value={notes}
          maxLength={SPECIAL_REQUESTS_MAX_LENGTH}
          onChange={(event) => onChangeNotes(event.target.value)}
          placeholder="Any special requests? (e.g. senior citizen, wheelchair, photoshoot, special darshan, etc.)"
          rows={3}
          className="w-full resize-none rounded-12 bg-transparent px-[18px] pb-[26px] pt-4 text-13-5 text-gty-ink outline-none placeholder:text-gty-placeholder"
        />
        <span aria-hidden="true" className="absolute bottom-2 right-[14px] text-11-5 text-gty-faint">
          {notes.length}/{SPECIAL_REQUESTS_MAX_LENGTH}
        </span>
      </div>
    </div>
  );
}
