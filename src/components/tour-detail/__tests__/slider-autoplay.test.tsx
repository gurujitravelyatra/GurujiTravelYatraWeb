import { act, fireEvent, render, screen } from '@testing-library/react';

import type { TourPhoto } from '@/lib/tour-detail';
import { TourGallery } from '../TourGallery';
import { SLIDER_AUTOPLAY_MS, SLIDER_RESUME_MS, SLIDER_SLIDE_MS } from '../useSliderAutoplay';

jest.mock('next/image', () => ({
  __esModule: true,
  default: (allProps: Record<string, unknown>) => {
    const props = { ...allProps };
    delete props.fill;
    delete props.priority;
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

const PHOTOS: TourPhoto[] = [1, 2, 3].map((i) => ({ url: `https://res.cloudinary.com/demo/image/upload/p${i}.jpg`, alt: `Photo ${i}` }));
const WIDTH = 300;

let ioCallback: IntersectionObserverCallback = () => {};
let mobile = true;
let reduced = false;

function setup() {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('max-width') ? mobile : query.includes('reduce') ? reduced : false,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })) as unknown as typeof window.matchMedia;
  window.IntersectionObserver = jest.fn((cb: IntersectionObserverCallback) => {
    ioCallback = cb;
    return { observe: jest.fn(), disconnect: jest.fn(), unobserve: jest.fn(), takeRecords: () => [] };
  }) as unknown as typeof IntersectionObserver;
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => WIDTH });
}

const slider = () => screen.getByTestId('tour-gallery-slider');
const advance = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const settle = () => {
  act(() => {
    fireEvent.scroll(slider());
  });
};

describe('Phone photo slider autoplay (Round 9, Part 3)', () => {
  const originalMatchMedia = window.matchMedia;
  const originalIO = window.IntersectionObserver;
  beforeEach(() => {
    jest.useFakeTimers();
    mobile = true;
    reduced = false;
    setup();
  });
  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = originalMatchMedia;
    window.IntersectionObserver = originalIO;
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
  });

  it('slides one photo every 4s in 500ms, updates the counter and loops back to the first', () => {
    render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    advance(SLIDER_AUTOPLAY_MS - 10);
    expect(slider().scrollLeft).toBe(0);
    advance(10 + SLIDER_SLIDE_MS + 50);
    expect(slider().scrollLeft).toBe(WIDTH);
    settle();
    expect(screen.getByTestId('tour-gallery-counter')).toHaveTextContent('2 / 3');
    advance(SLIDER_AUTOPLAY_MS);
    expect(slider().scrollLeft).toBe(WIDTH * 2);
    advance(SLIDER_AUTOPLAY_MS);
    expect(slider().scrollLeft).toBe(0);
    settle();
    expect(screen.getByTestId('tour-gallery-counter')).toHaveTextContent('1 / 3');
  });

  it('pauses while touched and resumes 6s after the finger lifts', () => {
    render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    fireEvent.touchStart(slider());
    advance(SLIDER_AUTOPLAY_MS * 3);
    expect(slider().scrollLeft).toBe(0);
    fireEvent.touchEnd(slider());
    advance(SLIDER_RESUME_MS - 100);
    expect(slider().scrollLeft).toBe(0);
    advance(100 + SLIDER_SLIDE_MS + 50);
    expect(slider().scrollLeft).toBe(WIDTH);
  });

  it('pauses while off-screen and while the tab is hidden', () => {
    render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    act(() => ioCallback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver));
    advance(SLIDER_AUTOPLAY_MS * 3);
    expect(slider().scrollLeft).toBe(0);
    act(() => ioCallback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));

    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    advance(SLIDER_AUTOPLAY_MS * 3);
    expect(slider().scrollLeft).toBe(0);
    visibility.mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    advance(SLIDER_AUTOPLAY_MS + SLIDER_SLIDE_MS + 50);
    expect(slider().scrollLeft).toBe(WIDTH);
    visibility.mockRestore();
  });

  it('never plays with reduced motion, or from md up', () => {
    reduced = true;
    const first = render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    advance(SLIDER_AUTOPLAY_MS * 3);
    expect(slider().scrollLeft).toBe(0);
    first.unmount();

    reduced = false;
    mobile = false;
    render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    advance(SLIDER_AUTOPLAY_MS * 3);
    expect(slider().scrollLeft).toBe(0);
  });

  it('tapping a photo still opens the all-photos view, and autoplay stops while it is open', () => {
    render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    const sliderButtons = Array.from(slider().querySelectorAll('button'));
    fireEvent.click(sliderButtons[0]);
    expect(screen.getAllByRole('dialog').length).toBeGreaterThan(0);
    advance(SLIDER_AUTOPLAY_MS * 3);
    expect(slider().scrollLeft).toBe(0);
  });

  it('loads the next photo ahead of time', () => {
    render(<TourGallery photos={PHOTOS} tourName="Kashmir" tagline="" />);
    const images = slider().querySelectorAll('img');
    expect(images[1]).toHaveAttribute('loading', 'eager');
    expect(images[2]).toHaveAttribute('loading', 'lazy');
  });
});
