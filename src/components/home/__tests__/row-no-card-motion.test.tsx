import { act, render, screen } from '@testing-library/react';

import type { CrmTourCard } from '@/server/crm/types';
import { FeatureBoxRow } from '../FeatureBoxRow';
import { InstagramStrip } from '../InstagramStrip';
import { RowFade } from '../RowFade';
import { TourCardGrid } from '../TourCardGrid';
import { TourRailSection } from '../TourRailSection';

function tour(i: number): CrmTourCard {
  return {
    slug: `tour-${i}`,
    name: `Tour ${i}`,
    category: 'Domestic',
    shortDescription: null,
    coverImageUrl: `https://res.cloudinary.com/demo/image/upload/v1/tour-${i}.jpg`,
    durationDays: 5,
    durationNights: 4,
    price: null,
    primaryPlace: null,
    nextDeparture: null,
  } as unknown as CrmTourCard;
}

const TOURS = Array.from({ length: 6 }, (_, i) => tour(i + 1));

describe('Round 9, Part 1: horizontal rows have no per-card entrance', () => {
  it('tour rail: each card link sits directly in its list item, snap is proximity, the first two photos load eagerly', () => {
    render(<TourRailSection title="Explore India" railLabel="India tours" tours={TOURS} className="" railTestId="rail" />);
    const row = screen.getByTestId('rail');
    expect(row).toHaveClass('snap-x', 'snap-proximity');
    expect(row).not.toHaveClass('snap-mandatory');
    const items = Array.from(row.querySelectorAll(':scope > li'));
    expect(items).toHaveLength(6);
    for (const item of items) expect(item.firstElementChild?.tagName).toBe('A');
    const images = row.querySelectorAll('img');
    expect(images[0]).toHaveAttribute('loading', 'eager');
    expect(images[1]).toHaveAttribute('loading', 'eager');
    expect(images[2]).toHaveAttribute('loading', 'lazy');
    expect(images[0].getAttribute('sizes')).toBeTruthy();
    expect(images[0].getAttribute('srcset')).toContain('w_400');
  });

  it('tour grid (phone row on /tour-packages and /group-tours): cards are not wrapped in a motion element', () => {
    render(<TourCardGrid items={TOURS.map((t) => ({ key: t.slug, tour: t }))} label="All tours" data-testid="grid" />);
    const row = screen.getByTestId('grid');
    expect(row).toHaveClass('max-md:snap-proximity');
    for (const item of Array.from(row.querySelectorAll(':scope > li'))) {
      expect(item.querySelector('[style*="transform"]')).toBeNull();
    }
  });

  it('feature boxes: no scale or opacity tied to the scroll position', () => {
    render(<FeatureBoxRow items={[{ key: 'a', icon: null, title: 'A', description: 'a' }]} label="Boxes" desktopGridClassName="md:grid-cols-3" />);
    const box = screen.getByTestId('feature-box');
    expect(box.className).not.toMatch(/opacity|--focus|stagger/);
    expect(box.innerHTML).not.toMatch(/--focus|scale\(/);
  });

  it('Instagram tiles: no per-tile motion wrapper (Round 10 replaced the postcards)', () => {
    render(<InstagramStrip instagramUrl="https://www.instagram.com/gurujitravelyatra/" posts={[{ id: '1', postUrl: 'https://www.instagram.com/p/abc/', coverImageUrl: '', caption: 'Snow day' }]} />);
    for (const item of Array.from(screen.getByTestId('instagram-row').querySelectorAll(':scope > li'))) {
      expect(item.firstElementChild?.tagName).toBe('A');
      expect(item.className).not.toMatch(/opacity|delay|stagger/);
    }
  });
});

describe('RowFade', () => {
  const originalIO = window.IntersectionObserver;
  afterEach(() => {
    window.IntersectionObserver = originalIO;
  });

  it('leaves a row that is already on screen alone (never hidden)', () => {
    render(
      <RowFade>
        <p>Row</p>
      </RowFade>
    );
    expect(screen.getByText('Row').parentElement).toHaveAttribute('data-row-fade', 'static');
    expect(screen.getByText('Row')).toBeVisible();
  });

  it('a row below the fold fades in once, as a whole, in at most 300ms', () => {
    let trigger: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {};
    window.IntersectionObserver = jest.fn((cb: IntersectionObserverCallback) => {
      trigger = (entries) => cb(entries as IntersectionObserverEntry[], {} as IntersectionObserver);
      return { observe: jest.fn(), disconnect: jest.fn(), unobserve: jest.fn(), takeRecords: () => [] };
    }) as unknown as typeof IntersectionObserver;
    const rect = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 5000 } as DOMRect);

    render(
      <RowFade>
        <p>Row</p>
      </RowFade>
    );
    const wrapper = screen.getByText('Row').parentElement as HTMLElement;
    expect(wrapper).toHaveAttribute('data-row-fade', 'pending');
    expect(wrapper.style.opacity).toBe('0');
    act(() => trigger([{ isIntersecting: true }]));
    expect(wrapper).toHaveAttribute('data-row-fade', 'in');
    expect(wrapper.style.opacity).toBe('1');
    expect(wrapper.style.transition).toBe('opacity 300ms ease-out');
    rect.mockRestore();
  });
});
