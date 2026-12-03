import { act, fireEvent, render, screen, within } from '@testing-library/react';

import type { TourPhoto } from '@/lib/tour-detail';

import { isLargeTile } from '../AllPhotosDialog';
import { TourGallery, gridTileClass } from '../TourGallery';

/** Round 7, Part A — the tour page photo area, the all-photos view and the lightbox. */

function photos(count: number): TourPhoto[] {
  return Array.from({ length: count }, (_, index) => ({
    url: `https://media.gurujitravelyatra.com/tour-images/p${index + 1}.jpg`,
    alt: `Test Tour photo ${index + 1}`,
  }));
}

function renderGallery(count: number) {
  return render(<TourGallery photos={photos(count)} tourName="Test Tour" tagline="A test tagline" />);
}

const grid = () => screen.getByTestId('tour-gallery-grid');
const gridButtons = () => within(grid()).getAllByRole('button', { name: /^Open Test Tour photo/ });

describe('TourGallery desktop grid', () => {
  it.each([
    [1, ['col-span-4 row-span-2 rounded-3xl']],
    [2, ['col-span-2 row-span-2 rounded-l-3xl', 'col-span-2 row-span-2 rounded-r-3xl']],
    [3, ['col-span-2 row-span-2 rounded-l-3xl', 'col-span-2 rounded-tr-3xl', 'col-span-2 rounded-br-3xl']],
    [4, ['col-span-2 row-span-2 rounded-l-3xl', 'col-span-2 rounded-tr-3xl', '', 'rounded-br-3xl']],
    [5, ['col-span-2 row-span-2 rounded-l-3xl', '', 'rounded-tr-3xl', '', 'rounded-br-3xl']],
  ])('%i photo(s): every tile filled, outer corners rounded', (count, classes) => {
    expect(classes.map((_, index) => gridTileClass(index, count))).toEqual(classes);
    renderGallery(count);
    expect(gridButtons()).toHaveLength(count);
  });

  it('12 photos: five tiles, and the pill says "Show all images" with +7', () => {
    renderGallery(12);
    expect(gridButtons()).toHaveLength(5);
    const pill = within(grid()).getByRole('button', { name: /Show all images/ });
    expect(pill).toHaveTextContent('+7');
  });

  it('one photo has no "Show all images" pill and no counter', () => {
    renderGallery(1);
    expect(screen.queryByRole('button', { name: /Show all images/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId('tour-gallery-counter')).not.toBeInTheDocument();
  });

  it('the mobile slider holds every photo, with a "1 / N" counter', () => {
    renderGallery(12);
    expect(within(screen.getByTestId('tour-gallery-slider')).getAllByRole('listitem')).toHaveLength(12);
    expect(screen.getByTestId('tour-gallery-counter')).toHaveTextContent('1 / 12');
  });
});

describe('all photos view and lightbox', () => {
  it('every 1st and 6th photo of ten is large', () => {
    expect([0, 1, 4, 5, 6, 10, 15].map(isLargeTile)).toEqual([true, false, false, true, false, true, true]);
  });

  it('a tile opens the view at that photo; the lightbox steps, counts, and Escape closes the lightbox first, then the view', () => {
    renderGallery(12);
    const third = gridButtons()[2];
    act(() => fireEvent.click(third));

    const view = screen.getByRole('dialog', { name: 'Test Tour photo gallery' });
    expect(view).toHaveAttribute('aria-modal', 'true');
    expect(within(view).getByText('12 photos')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');
    const tiles = within(view).getAllByTestId('all-photos-tile');
    expect(tiles).toHaveLength(12);
    expect(document.activeElement).toBe(tiles[2]);
    expect(within(tiles[0]).getByRole('img')).toHaveAttribute('alt', 'Test Tour photo 1');

    act(() => fireEvent.click(tiles[3]));
    const lightbox = screen.getByRole('dialog', { name: 'Photo 4 of 12' });
    expect(within(lightbox).getByTestId('lightbox-counter')).toHaveTextContent('4 / 12');
    act(() => fireEvent.click(within(lightbox).getByRole('button', { name: 'Next photo' })));
    expect(screen.getByTestId('lightbox-counter')).toHaveTextContent('5 / 12');
    act(() => fireEvent.keyDown(document, { key: 'ArrowLeft' }));
    act(() => fireEvent.keyDown(document, { key: 'ArrowLeft' }));
    expect(screen.getByTestId('lightbox-counter')).toHaveTextContent('3 / 12');

    act(() => fireEvent.keyDown(document, { key: 'Escape' }));
    expect(screen.queryByTestId('lightbox')).not.toBeInTheDocument();
    expect(screen.getByTestId('all-photos')).toBeInTheDocument();

    act(() => fireEvent.keyDown(document, { key: 'Escape' }));
    expect(screen.queryByTestId('all-photos')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('the lightbox wraps from the last photo to the first, and a swipe moves it', () => {
    renderGallery(3);
    act(() => fireEvent.click(gridButtons()[0]));
    act(() => fireEvent.click(screen.getAllByTestId('all-photos-tile')[2]));
    act(() => fireEvent.keyDown(document, { key: 'ArrowRight' }));
    expect(screen.getByTestId('lightbox-counter')).toHaveTextContent('1 / 3');
    const lightbox = screen.getByTestId('lightbox');
    act(() => {
      fireEvent.touchStart(lightbox, { touches: [{ clientX: 300 }] });
      fireEvent.touchEnd(lightbox, { changedTouches: [{ clientX: 120 }] });
    });
    expect(screen.getByTestId('lightbox-counter')).toHaveTextContent('2 / 3');
  });

  it('closing returns focus to what opened it', async () => {
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    renderGallery(5);
    const pill = screen.getByRole('button', { name: /Show all images/ });
    pill.focus();
    act(() => fireEvent.click(pill));
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Close photos' })));
    expect(document.activeElement).toBe(pill);
    jest.restoreAllMocks();
  });

  it('Tab stays inside the view', () => {
    renderGallery(2);
    act(() => fireEvent.click(gridButtons()[0]));
    const view = screen.getByTestId('all-photos');
    const buttons = within(view).getAllByRole('button');
    buttons[buttons.length - 1].focus();
    act(() => fireEvent.keyDown(document, { key: 'Tab' }));
    expect(view.contains(document.activeElement)).toBe(true);
  });
});
