import { TripFinder } from './TripFinder';

export interface TripFinderBarProps {
  /** Real CRM place names + states for the destination suggestions — see `TripFinder`. */
  destinationSuggestions: string[];
}

/**
 * The home page's Trip Finder SECTION (cream band, spacing). The card inside
 * is the shared `TripFinder` (round 4, Part 8), the same one the listing
 * pages use.
 */
export function TripFinderBar({ destinationSuggestions }: TripFinderBarProps) {
  return (
    <section className="relative z-20 bg-redux-cream px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <TripFinder destinationSuggestions={destinationSuggestions} data-testid="section-3-trip-finder" />
    </section>
  );
}
