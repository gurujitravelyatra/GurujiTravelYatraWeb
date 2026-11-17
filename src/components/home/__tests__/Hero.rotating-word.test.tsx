import { act, render, screen, within } from '@testing-library/react';

import { Hero } from '../Hero';
import { ModalProvider } from '@/components/modals/modal-context';

const STATS = { showFiguresNote: false } as const;

function setReducedMotion(reduce: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduce && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function renderHero(headline: string | null = 'Journeys That Stay Forever') {
  return render(
    <ModalProvider>
      <Hero headline={headline} subtext={null} stats={STATS} />
    </ModalProvider>
  );
}

describe('Hero rotating last word (round 4, part 2)', () => {
  afterEach(() => jest.useRealTimers());

  it('reads one stable sentence to assistive tech, with the full stop after the word', () => {
    setReducedMotion(false);
    renderHero();
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Journeys That Stay Forever.');
  });

  it('marks the animated part aria-hidden and reserves the width of every word', () => {
    setReducedMotion(false);
    renderHero();
    const rotator = screen.getByTestId('hero-rotating-word');
    expect(rotator).toHaveAttribute('aria-hidden', 'true');
    const reserved = Array.from(rotator.querySelectorAll('em.invisible')).map((node) => node.textContent);
    expect(reserved).toEqual(['Forever.', 'Timeless.', 'Unforgettable.']);
  });

  it('shows "Forever" first (the server HTML) and rotates after the entrance animation', () => {
    jest.useFakeTimers();
    setReducedMotion(false);
    renderHero();
    const visible = () =>
      within(screen.getByTestId('hero-rotating-word'))
        .getAllByText(/\.$/)
        .filter((node) => !node.classList.contains('invisible'))
        .map((node) => node.textContent);
    expect(visible()).toEqual(['Forever.']);
    act(() => {
      jest.advanceTimersByTime(1500 + 2500);
    });
    expect(visible()).toContain('Timeless.');
  });

  it('never rotates with reduced motion', () => {
    jest.useFakeTimers();
    setReducedMotion(true);
    renderHero();
    act(() => {
      jest.advanceTimersByTime(20000);
    });
    const visible = within(screen.getByTestId('hero-rotating-word'))
      .getAllByText(/\.$/)
      .filter((node) => !node.classList.contains('invisible'))
      .map((node) => node.textContent);
    expect(visible).toEqual(['Forever.']);
  });

  it('keeps the CRM\'s own first word and punctuation', () => {
    setReducedMotion(true);
    renderHero('Journeys That Stay Magical!');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Journeys That Stay Magical!');
  });
});
