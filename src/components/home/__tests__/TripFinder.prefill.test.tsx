import { render, screen } from '@testing-library/react';

import { TripFinder } from '../TripFinder';
import { destinationSuggestionsFrom, monthNameFromKey, tabForCategory } from '@/lib/trip-finder-prefill';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));

describe('shared TripFinder prefill (round 4, part 8)', () => {
  it('pre-selects the given tab and prefills destination, month and travellers', () => {
    render(
      <TripFinder
        destinationSuggestions={['Kashmir']}
        initialTab="custom"
        initialDestination="Kashmir"
        initialMonth="March"
        initialTravellers="5+"
      />
    );
    expect(screen.getByRole('button', { name: 'Custom Trip' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Where do you want to go?')).toHaveValue('Kashmir');
    expect(screen.getByLabelText('Journey month')).toHaveValue('March');
    expect(screen.getByLabelText('Travellers')).toHaveValue('5+');
  });

  it('falls back to the first tab and safe defaults for unknown values', () => {
    render(<TripFinder destinationSuggestions={[]} initialMonth="2026-03" initialTravellers="99" />);
    expect(screen.getByRole('button', { name: 'Spiritual Yatra' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Journey month')).toHaveValue('');
    expect(screen.getByLabelText('Travellers')).toHaveValue('2');
  });
});

describe('trip-finder-prefill helpers', () => {
  it('turns a YYYY-MM filter into a month name', () => {
    expect(monthNameFromKey('2026-03')).toBe('March');
    expect(monthNameFromKey('2026-13')).toBeUndefined();
    expect(monthNameFromKey(undefined)).toBeUndefined();
  });

  it('maps a listing category to its tab; International has none', () => {
    expect(tabForCategory('Group')).toBe('group');
    expect(tabForCategory('Spiritual')).toBe('spiritual');
    expect(tabForCategory('International')).toBeUndefined();
  });

  it('suggests real place names and states, de-duplicated', () => {
    expect(
      destinationSuggestionsFrom([
        { name: 'Manali', region: 'Himachal Pradesh' },
        { name: 'Kasol', region: 'Himachal Pradesh' },
      ])
    ).toEqual(['Manali', 'Himachal Pradesh', 'Kasol']);
  });
});
