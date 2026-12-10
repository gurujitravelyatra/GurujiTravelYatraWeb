'use client';

import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera } from 'lucide-react';

import type { TourPhoto } from '@/lib/tour-detail';

import { AllPhotosDialog } from './AllPhotosDialog';
import { useSliderAutoplay } from './useSliderAutoplay';

/**
 * Round 7, Part A: the photo area at the top of the tour page.
 *
 * md and up, the Avian layout (measured): a 4 x 2 grid, 8px gaps, the first
 * photo filling the left half, the outer corners rounded 24px, every tile a
 * black button whose photo zooms to 1.05 over 300ms on hover. Fewer than
 * five photos use the brief's layouts (never an empty box).
 *
 * Below md, one full-width swipe slider (4:3, 20px corners) with a "3 / 12"
 * counter. Every tile and the pill open the all-photos view at that photo.
 *
 * Round 9, Part 3: below md the slider plays by itself (every 4s, 500ms
 * slide, loops; pauses on touch, off-screen, hidden tab, open photos view;
 * never with reduced motion), see `useSliderAutoplay`. The next photo is
 * loaded ahead. Desktop grid unchanged.
 */

export interface TourGalleryProps {
  photos: TourPhoto[];
  tourName: string;
  tagline: string;
}

const MAX_GRID = 5;

/** Grid placement and outer-corner rounding for tile `index` of `count` (1-5) on md and up. */
export function gridTileClass(index: number, count: number): string {
  if (count === 1) return 'col-span-4 row-span-2 rounded-3xl';
  if (count === 2) return index === 0 ? 'col-span-2 row-span-2 rounded-l-3xl' : 'col-span-2 row-span-2 rounded-r-3xl';
  if (index === 0) return 'col-span-2 row-span-2 rounded-l-3xl';
  if (count === 3) return index === 1 ? 'col-span-2 rounded-tr-3xl' : 'col-span-2 rounded-br-3xl';
  if (count === 4) return ['', 'col-span-2 rounded-tr-3xl', '', 'rounded-br-3xl'][index];
  return ['', '', 'rounded-tr-3xl', '', 'rounded-br-3xl'][index];
}

export function TourGallery({ photos, tourName, tagline }: TourGalleryProps) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const openerRef = useRef<HTMLElement | null>(null);
  const sliderRef = useRef<HTMLUListElement>(null);
  useSliderAutoplay(sliderRef, photos.length, openAt !== null);

  const open = (index: number, opener: HTMLElement) => {
    openerRef.current = opener;
    setOpenAt(index);
  };
  const close = useCallback(() => {
    setOpenAt(null);
    window.requestAnimationFrame(() => openerRef.current?.focus());
  }, []);

  const onSlideScroll = () => {
    const row = sliderRef.current;
    if (!row || row.clientWidth === 0) return;
    const next = Math.round(row.scrollLeft / row.clientWidth);
    setSlide((current) => (current === next ? current : next));
  };

  if (photos.length === 0) return null;

  const grid = photos.slice(0, MAX_GRID);
  const extra = photos.length - grid.length;
  const multiple = photos.length > 1;

  return (
    <div data-testid="tour-gallery">
      {/* md and up: the Avian grid. */}
      <div className="hidden h-[clamp(420px,70vh,560px)] grid-cols-4 grid-rows-2 gap-2 md:grid" data-testid="tour-gallery-grid">
        {grid.map((photo, index) => {
          const big = index === 0 || grid.length <= 2;
          const last = index === grid.length - 1;
          return (
            <div key={photo.url} className={`relative overflow-hidden ${gridTileClass(index, grid.length)}`}>
              <button
                type="button"
                onClick={(event) => open(index, event.currentTarget)}
                aria-label={`Open ${photo.alt}`}
                className="group absolute inset-0 block overflow-hidden bg-black outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-redux-crimson"
              >
                <Image
                  src={photo.url}
                  alt={photo.alt}
                  fill
                  priority={index === 0}
                  sizes={big ? '(min-width: 1320px) 660px, 50vw' : '(min-width: 1320px) 330px, 25vw'}
                  className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                {index === 0 && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />}
              </button>
              {last && multiple && (
                <button
                  type="button"
                  onClick={(event) => open(0, event.currentTarget)}
                  className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-[13px] font-bold text-redux-ink shadow-sm outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-redux-crimson"
                >
                  <Camera size={16} aria-hidden="true" />
                  Show all images
                  {extra > 0 && <span className="text-redux-ink-mute">+{extra}</span>}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Below md: one swipe slider of every photo. */}
      <div className="relative md:hidden">
        <ul
          ref={sliderRef}
          onScroll={onSlideScroll}
          aria-label={`${tourName} photos`}
          data-testid="tour-gallery-slider"
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[20px]"
        >
          {photos.map((photo, index) => (
            <li key={photo.url} className="relative aspect-[4/3] w-full flex-none snap-start overflow-hidden bg-black">
              <button
                type="button"
                onClick={(event) => open(index, event.currentTarget)}
                aria-label={`Open ${photo.alt}`}
                className="absolute inset-0 outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-redux-crimson"
              >
                <Image
                  src={photo.url}
                  alt={photo.alt}
                  fill
                  priority={index === 0}
                  // Round 9: the photo the slider shows next is fetched ahead (and the first again before looping back).
                  loading={index === 0 ? undefined : index <= slide + 1 ? 'eager' : 'lazy'}
                  sizes="(min-width: 768px) 1px, 100vw"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
        {multiple && (
          <span aria-hidden="true" data-testid="tour-gallery-counter" className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white">
            {slide + 1} / {photos.length}
          </span>
        )}
      </div>

      {openAt !== null &&
        createPortal(<AllPhotosDialog photos={photos} tourName={tourName} tagline={tagline} startIndex={openAt} onClose={close} />, document.body)}
    </div>
  );
}
