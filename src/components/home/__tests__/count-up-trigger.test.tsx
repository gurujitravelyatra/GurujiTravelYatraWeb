import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';

import { COUNT_UP_ROOT_MARGIN, COUNT_UP_THRESHOLD, CountUpStat, useCountUpTrigger } from '../CountUpStat';

/** Round 10, section 3: final number in the server HTML, 15% trigger, no count with reduced motion. */

function Box({ value }: { value: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useCountUpTrigger(ref);
  return (
    <div ref={ref} data-start={start ? '' : undefined} data-testid="box">
      <CountUpStat value={value} stagger={0} start={start} />
    </div>
  );
}

describe('CountUpStat', () => {
  it('first renders the final CRM string (the server HTML), number and "+" together without wrapping', () => {
    render(<CountUpStat value="10,000+" stagger={0} start={false} />);
    expect(screen.getByTestId('count-up')).toHaveTextContent('10,000+');
    expect(screen.getByTestId('count-up')).toHaveClass('whitespace-nowrap', 'tabular-nums');
    expect(screen.queryByTestId('count-up-live')).toBeNull();
  });

  it('observes with threshold 0.15 and rootMargin "0px 0px -10% 0px", and starts when the box intersects', () => {
    const observe = jest.fn();
    let callback: IntersectionObserverCallback = () => {};
    const options: IntersectionObserverInit[] = [];
    const Original = window.IntersectionObserver;
    window.IntersectionObserver = jest.fn((cb: IntersectionObserverCallback, init?: IntersectionObserverInit) => {
      callback = cb;
      options.push(init ?? {});
      return { observe, disconnect: jest.fn(), unobserve: jest.fn(), takeRecords: () => [], root: null, rootMargin: '', thresholds: [] };
    }) as unknown as typeof IntersectionObserver;
    try {
      render(<Box value="8+" />);
      expect(options[0]).toEqual({ threshold: COUNT_UP_THRESHOLD, rootMargin: COUNT_UP_ROOT_MARGIN });
      expect(COUNT_UP_THRESHOLD).toBe(0.15);
      expect(screen.getByTestId('box')).not.toHaveAttribute('data-start');
      act(() => callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
      expect(screen.getByTestId('box')).toHaveAttribute('data-start');
    } finally {
      window.IntersectionObserver = Original;
    }
  });

  it('with reduced motion keeps the final number and never shows a counting layer', () => {
    const original = window.matchMedia;
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener: jest.fn(), removeEventListener: jest.fn(), addListener: jest.fn(), removeListener: jest.fn() }));
    try {
      jest.useFakeTimers();
      render(<CountUpStat value="10,000+" stagger={0} start />);
      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(screen.queryByTestId('count-up-live')).toBeNull();
      expect(screen.getByTestId('count-up')).toHaveTextContent('10,000+');
    } finally {
      jest.useRealTimers();
      window.matchMedia = original;
    }
  });
});
