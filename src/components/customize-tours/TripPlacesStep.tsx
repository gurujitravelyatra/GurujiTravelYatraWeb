'use client';

import type { CrmPlace } from '@/server/crm/types';
import { PhotoPlaceholder } from '@/components/ui/photo-placeholder';
import { cn } from '@/lib/utils';

import type { TripStop } from './TripBuilder';
import { StepHeader } from './StepHeader';

export interface TripPlacesStepProps {
  placeOptions: CrmPlace[];
  trip: TripStop[];
  /** Round 4, Part 10b: adds the place, or takes it out again when it is already in the route. */
  onToggle: (place: CrmPlace) => void;
}

/**
 * Export lines 584-605 ("Add Places to Your Trip"). Round 4: the inert search
 * field is gone (see below) and each place card is a real toggle: tap to add,
 * tap again to take it out of the route (the badge shows ✓ while added).
 * Historical note — the search field + "Add"
 * button are `onClick="{{ noop }}"` in the export — per the task brief this
 * stays inert, rendered as disabled native controls (screen readers announce
 * the disabled state) rather than invented search behaviour. "Popular
 * Destinations" is a plain `<span>` badge in the export (no handler), kept
 * that way here. The place grid comes from `tripPlaceOptions`
 * (places.fixture.ts) — real data, not invented.
 */
export function TripPlacesStep({ placeOptions, trip, onToggle }: TripPlacesStepProps) {
  return (
    <div className="flex flex-col gap-4">
      <StepHeader
        step={1}
        title="Add Places to Your Trip"
        // Round 4, Parts 8 / 10b: the disabled "Search a place... Add / Coming
        // soon" field that sat here never worked and is removed; searching is
        // the shared Trip Finder at the top of the page (Custom Trip tab), whose
        // destination is added here as a stop when it names one of these places.
        subtitle="Tap the places you want to include in your trip."
        trailing={
          <span className="inline-flex flex-none items-center whitespace-nowrap rounded-pill border border-gty-red-300 bg-gty-red-150 px-4 py-[9px] text-12-5 font-semibold text-gty-primary">
            Popular Destinations
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-3 640:grid-cols-3 860:grid-cols-4">
        {placeOptions.map((place) => {
          const isAdded = trip.some((stop) => stop.slug === place.slug);
          return (
            <button
              key={place.slug}
              type="button"
              aria-pressed={isAdded}
              aria-label={`Add ${place.name} to your trip`}
              onClick={() => onToggle(place)}
              className="flex flex-col overflow-hidden rounded-12 border border-gty-border-4 bg-gty-white text-left transition-shadow duration-gty-fast ease-gty hover:shadow-gty-sm"
            >
              <span className="relative block h-[88px] w-full flex-none">
                <PhotoPlaceholder photoKey={place.name} imageUrl={place.imageUrl} alt="" className="h-full w-full" />
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-pill text-14 font-bold',
                    isAdded ? 'bg-gty-primary text-gty-white' : 'bg-gty-white/90 text-gty-primary shadow-gty-xs'
                  )}
                >
                  {isAdded ? '✓' : '+'}
                </span>
              </span>
              <span className="truncate px-2 py-3 text-center text-13 font-semibold text-gty-ink">{place.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
