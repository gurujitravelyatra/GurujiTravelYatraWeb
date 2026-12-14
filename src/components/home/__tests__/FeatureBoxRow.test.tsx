import { act, render, screen } from '@testing-library/react';

import { FeatureBoxRow, MARQUEE_RESUME_MS, MARQUEE_SPEED_PX_S } from '../FeatureBoxRow';

const ITEMS = [
  { key: 'a', icon: <span />, title: 'Curated Yatras', description: 'One' },
  { key: 'b', icon: <span />, title: 'Pure Veg Meals', description: 'Two' },
  { key: 'c', icon: <span />, title: 'Safe & Comfortable', description: 'Three' },
];

function mockMedia({ mobile, reduce }: { mobile: boolean; reduce: boolean }) {
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: query.includes('max-width') ? mobile : query.includes('reduce') ? reduce : false,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  }));
}

describe('FeatureBoxRow (round 4 parts 4/10c; round 10 section 4)', () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  it('is a labelled list: a scroll row below 768px, the given grid from 768px up, and no dots', () => {
    mockMedia({ mobile: false, reduce: false });
    render(<FeatureBoxRow items={ITEMS} label="Why travel with GTY" desktopGridClassName="md:grid-cols-2 lg:grid-cols-5" />);
    const row = screen.getByRole('list', { name: 'Why travel with GTY' });
    expect(row).toHaveClass('flex', 'overflow-x-auto', 'no-scrollbar', 'scroll-px-4', '-mx-4', 'px-4');
    expect(row).toHaveClass('md:grid', 'md:overflow-visible', 'md:grid-cols-2', 'lg:grid-cols-5');
    expect(screen.getAllByTestId('feature-box')).toHaveLength(3);
    expect(screen.queryAllByTestId('feature-box-copy')).toHaveLength(0);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('on a phone adds aria-hidden copies (hidden from 768px) for a seamless loop and drops snap', () => {
    mockMedia({ mobile: true, reduce: false });
    render(<FeatureBoxRow items={ITEMS} label="Boxes" desktopGridClassName="md:grid-cols-3" />);
    const copies = screen.getAllByTestId('feature-box-copy');
    expect(copies).toHaveLength(3);
    copies.forEach((copy) => expect(copy).toHaveAttribute('aria-hidden', 'true'));
    copies.forEach((copy) => expect(copy).toHaveClass('md:hidden'));
    expect(screen.getByRole('list', { name: 'Boxes' })).not.toHaveClass('snap-x');
    expect(MARQUEE_SPEED_PX_S).toBe(30);
    expect(MARQUEE_RESUME_MS).toBe(3000);
  });

  it('drifts on a phone, holds while touched, and resumes 3s after release', () => {
    mockMedia({ mobile: true, reduce: false });
    jest.useFakeTimers();
    try {
      render(<FeatureBoxRow items={ITEMS} label="Boxes" desktopGridClassName="md:grid-cols-3" />);
      const row = screen.getByRole('list', { name: 'Boxes' });
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      const drifted = row.scrollLeft;
      expect(drifted).toBeGreaterThan(20);
      act(() => {
        row.dispatchEvent(new Event('touchstart'));
        jest.advanceTimersByTime(1000);
      });
      const held = row.scrollLeft;
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(row.scrollLeft).toBe(held);
      act(() => {
        row.dispatchEvent(new Event('touchend'));
        jest.advanceTimersByTime(2000);
      });
      expect(row.scrollLeft).toBe(held);
      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(row.scrollLeft).toBeGreaterThan(held);
    } finally {
      jest.useRealTimers();
    }
  });

  it('with reduced motion: no copies, no drift, a normal snapping row', () => {
    mockMedia({ mobile: true, reduce: true });
    jest.useFakeTimers();
    try {
      render(<FeatureBoxRow items={ITEMS} label="Boxes" desktopGridClassName="md:grid-cols-3" />);
      const row = screen.getByRole('list', { name: 'Boxes' });
      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(row.scrollLeft).toBe(0);
      expect(screen.queryAllByTestId('feature-box-copy')).toHaveLength(0);
      expect(row).toHaveClass('snap-x', 'snap-proximity');
    } finally {
      jest.useRealTimers();
    }
  });
});
