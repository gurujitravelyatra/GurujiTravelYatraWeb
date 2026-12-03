'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

import type { TourPhoto } from '@/lib/tour-detail';

import { useDialogKeys, useScrollLock } from './useDialogKeys';

/**
 * Round 7, Part A: the "Show all images" view (Avian reference, measured:
 * a white full-screen layer, `fixed inset-0 z-[1100]`, fading in over
 * 200ms, a sticky header, then a dense photo grid in a 1120px column) and
 * its lightbox (black, photo contained, counter top-left, close top-right,
 * previous / next, plus swipe and the arrow keys).
 *
 * Escape closes the lightbox first, then this view. Closing the lightbox
 * returns focus to the tile that opened it; closing this view is handled
 * by `TourGallery`, which returns focus to whatever opened it.
 */

/** Every 1st and 6th photo of each group of ten spans 2 x 2 (brief). */
export function isLargeTile(index: number): boolean {
  return index % 10 === 0 || index % 10 === 5;
}

export interface AllPhotosDialogProps {
  photos: TourPhoto[];
  tourName: string;
  tagline: string;
  /** The photo to scroll to (and focus) when the view opens. */
  startIndex: number;
  onClose: () => void;
}

export function AllPhotosDialog({ photos, tourName, tagline, startIndex, onClose }: AllPhotosDialogProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [lightbox, setLightbox] = useState<{ index: number; opener: number } | null>(null);

  useScrollLock(true);
  useDialogKeys(rootRef, lightbox === null, onClose);

  useEffect(() => {
    const tile = tileRefs.current[startIndex];
    tile?.scrollIntoView?.({ block: "center" });
    tile?.focus({ preventScroll: true });
  }, [startIndex]);

  const opener = lightbox?.opener ?? null;
  const closeLightbox = useCallback(() => {
    setLightbox(null);
    if (opener !== null) window.requestAnimationFrame(() => tileRefs.current[opener]?.focus());
  }, [opener]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${tourName} photo gallery`}
      data-testid="all-photos"
      className="fixed inset-0 z-[1100] flex flex-col bg-white font-redux-sans animate-tour-fade-in motion-reduce:animate-none"
    >
      <div className="sticky top-0 z-[1] border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-[1120px] items-start justify-between gap-4 px-5 py-4 md:px-8">
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-redux-ink">{tourName}</p>
            {tagline && <p className="mt-0.5 line-clamp-1 text-xs text-redux-ink-mute">{tagline}</p>}
          </div>
          <div className="flex flex-none items-center gap-3">
            <p className="text-sm text-redux-ink-mute">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close photos"
              className="grid h-10 w-10 place-items-center rounded-full text-redux-ink outline-none transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-redux-crimson"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        <ul className="mx-auto grid max-w-[1120px] grid-flow-row-dense auto-rows-[110px] grid-cols-2 gap-3 p-5 md:auto-rows-[150px] md:grid-cols-4 md:gap-4 md:p-8">
          {photos.map((photo, index) => {
            const large = isLargeTile(index);
            return (
              <li key={photo.url} className={large ? 'col-span-2 row-span-2' : undefined}>
                <button
                  ref={(element) => {
                    tileRefs.current[index] = element;
                  }}
                  type="button"
                  onClick={() => setLightbox({ index, opener: index })}
                  aria-label={`Open ${photo.alt}`}
                  data-testid="all-photos-tile"
                  className="group relative block h-full w-full overflow-hidden rounded-xl bg-stone-100 outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
                >
                  <Image
                    src={photo.url}
                    alt={photo.alt}
                    fill
                    sizes={large ? '(min-width: 768px) 520px, 100vw' : '(min-width: 768px) 260px, 50vw'}
                    className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {lightbox && (
        <Lightbox photos={photos} index={lightbox.index} onIndex={(index) => setLightbox((current) => (current ? { ...current, index } : current))} onClose={closeLightbox} />
      )}
    </div>
  );
}

interface LightboxProps {
  photos: TourPhoto[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/** Swipes shorter than this are taps. */
const SWIPE_PX = 50;

export function Lightbox({ photos, index, onIndex, onClose }: LightboxProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = photos.length;
  const go = useCallback((step: number) => onIndex((index + step + count) % count), [index, count, onIndex]);
  const onKey = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      else if (event.key === 'ArrowLeft') go(-1);
    },
    [go]
  );

  useDialogKeys(rootRef, true, onClose, onKey);
  useEffect(() => closeRef.current?.focus(), []);

  const onTouchStart = (event: TouchEvent) => {
    touchX.current = event.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = touchX.current;
    touchX.current = null;
    const end = event.changedTouches[0]?.clientX;
    if (start === null || end === undefined || Math.abs(end - start) < SWIPE_PX) return;
    go(end < start ? 1 : -1);
  };

  const photo = photos[index];
  const arrowClass =
    'grid h-11 w-11 place-items-center rounded-full border border-white/40 text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white';

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${count}`}
      data-testid="lightbox"
      className="fixed inset-0 z-[1110] bg-black text-white animate-tour-fade-in motion-reduce:animate-none"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <p aria-live="polite" className="absolute left-4 top-4 text-sm font-semibold" data-testid="lightbox-counter">
        {index + 1} / {count}
      </p>
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close photo"
        className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
      >
        <X size={22} aria-hidden="true" />
      </button>

      <div className="absolute inset-x-4 bottom-24 top-16 md:inset-x-16">
        <Image key={photo.url} src={photo.url} alt={photo.alt} fill sizes="100vw" className="object-contain" />
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-6 flex justify-center gap-3">
          <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={arrowClass}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next photo" className={arrowClass}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
