'use client';

import * as React from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';

import { REVIEW_MAX_PHOTOS, REVIEW_MESSAGES, REVIEW_PHOTO_ACCEPT } from '@/lib/review-form-rules';

import { PhotoProblem, preparePhoto, type PreparedPhoto } from './prepare-photo';

export interface PickedPhoto extends PreparedPhoto {
  id: string;
  originalName: string;
}

export interface PhotoPickerProps {
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  /** A message from the server about the photos (shown with the picker's own messages). */
  error?: string;
  /** Lets the form test helpers swap the browser resize for a plain pass-through. */
  prepare?: (file: File) => Promise<PreparedPhoto>;
}

let photoCounter = 0;

/**
 * Round 6, Part 1 — "Add photos" (optional, up to 4). Tap opens the phone's
 * own picker (camera or gallery — no `capture` attribute, so the phone
 * offers both); on a computer the box also takes dropped files. Each photo
 * is shrunk in the browser first (`preparePhoto`), shown as a thumbnail with
 * a remove button, and a wrong type or an over-size photo gets a clear
 * message naming the file. Photos over the limit of 4 are left out, saying so.
 */
export function PhotoPicker({ photos, onChange, error, prepare = preparePhoto }: PhotoPickerProps) {
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [problems, setProblems] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const photosRef = React.useRef(photos);
  React.useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // Free every thumbnail URL when the form goes away.
  React.useEffect(
    () => () => {
      for (const photo of photosRef.current) if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    },
    []
  );

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const room = REVIEW_MAX_PHOTOS - photosRef.current.length;
    const messages: string[] = [];
    if (files.length > room) messages.push(REVIEW_MESSAGES.photoCount);
    setBusy(true);
    const added: PickedPhoto[] = [];
    for (const file of files.slice(0, Math.max(0, room))) {
      try {
        const prepared = await prepare(file);
        photoCounter += 1;
        added.push({ ...prepared, id: `photo-${photoCounter}`, originalName: file.name });
      } catch (problem) {
        messages.push(problem instanceof PhotoProblem ? problem.message : `"${file.name}" ${REVIEW_MESSAGES.photoType}`);
      }
    }
    setBusy(false);
    setProblems(messages);
    if (added.length > 0) onChange([...photosRef.current, ...added]);
  };

  const remove = (id: string) => {
    const photo = photos.find((item) => item.id === id);
    if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    setProblems([]);
    onChange(photos.filter((item) => item.id !== id));
    inputRef.current?.focus();
  };

  const full = photos.length >= REVIEW_MAX_PHOTOS;
  const messages = [...problems, ...(error ? [error] : [])];
  const messagesId = `${inputId}-messages`;

  return (
    <div className="mb-enquiry-17">
      <label htmlFor={inputId} className="mb-enquiry-7 block text-10 font-bold uppercase leading-[15px] tracking-th text-enquiry-muted">
        Add photos<span className="text-9 leading-[1.5] text-enquiry-red"> (Optional)</span>
      </label>

      <div
        data-testid="photo-drop-zone"
        onDragOver={(event) => {
          event.preventDefault();
          if (!full) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!full) void addFiles(Array.from(event.dataTransfer.files));
        }}
        className={`rounded-10 border border-dashed bg-white p-3 transition-colors ${dragging ? 'border-enquiry-red bg-enquiry-blush' : 'border-enquiry-line'}`}
      >
        {photos.length > 0 && (
          <ul aria-label="Photos added" className="mb-3 grid grid-cols-4 gap-2">
            {photos.map((photo, index) => (
              <li key={photo.id} className="relative aspect-square overflow-hidden rounded-lg bg-enquiry-cream">
                {photo.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo.previewUrl} alt={`Photo ${index + 1}: ${photo.originalName}`} className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center p-1 text-center text-[10px] leading-tight text-enquiry-muted">
                    {photo.originalName}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => remove(photo.id)}
                  aria-label={`Remove photo ${index + 1} (${photo.originalName})`}
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white outline-none hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={REVIEW_PHOTO_ACCEPT}
          multiple
          disabled={full || busy}
          aria-describedby={messages.length > 0 ? messagesId : undefined}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = '';
            void addFiles(files);
          }}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          aria-hidden="true"
          className={`flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 py-2 text-13 font-bold text-enquiry-ink peer-focus-visible:ring-2 peer-focus-visible:ring-enquiry-red ${
            full || busy ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:text-enquiry-red'
          }`}
        >
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <ImagePlus size={18} aria-hidden="true" />}
          {busy ? 'Preparing photos…' : full ? `${REVIEW_MAX_PHOTOS} photos added` : photos.length > 0 ? 'Add another photo' : 'Tap to add photos'}
        </label>
        <p className="text-center text-11 leading-[16px] text-enquiry-muted">
          Up to {REVIEW_MAX_PHOTOS} photos · JPG, PNG, WEBP or HEIC<span className="hidden sm:inline"> · or drop them here</span>
        </p>
      </div>

      {messages.length > 0 && (
        <div id={messagesId} role="alert" className="mt-1.5 space-y-0.5 text-xs text-enquiry-red">
          {messages.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}
    </div>
  );
}
