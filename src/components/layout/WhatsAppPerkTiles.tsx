'use client';

import type { ReactNode } from 'react';
import { FileText, Phone, UserRound, Zap } from 'lucide-react';

import { useModal } from '@/components/modals/modal-context';

export interface WhatsAppPerkTilesProps {
  /** `tel:` number for "Travel Consultation" — the same resolved contact number as the section's "Call Us" button. */
  phoneTel: string;
}

/** The look of every tile, unchanged from round 3 (border, radius, padding and the hover lift/shadow). */
const TILE_CLASS =
  'block w-full rounded-2xl border border-stone-200/80 bg-white p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-redux-crimson/30 hover:shadow-[0_18px_35px_-20px_rgba(127,18,22,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2 focus-visible:ring-offset-redux-cream';

function TileBody({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <>
      <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-redux-crimson-tint text-redux-crimson">
        {icon}
      </span>
      <span className="mt-3 block text-[13px] font-bold leading-snug text-stone-800">{label}</span>
    </>
  );
}

const ENQUIRY_TILES = [
  { icon: <Zap size={17} />, label: 'Quick Response' },
  { icon: <UserRound size={17} />, label: 'Personalized Assistance' },
  { icon: <FileText size={17} />, label: 'Get Itinerary & Quotes' },
] as const;

/**
 * Round 4 (2026-11-18), Part 6c — the four tiles of the WhatsApp section are
 * real controls now (they were plain `<div>`s):
 *  - three open the SAME enquiry popup as "Enquire Now", with the tile's name
 *    as the popup's context chip;
 *  - "Travel Consultation" is a `tel:` link that starts a phone call.
 * Keyboard and screen-reader reachable (native `<button>`/`<a>`), with a
 * visible focus ring. Look and hover animation are exactly the old tiles'.
 * Same order as before.
 */
export function WhatsAppPerkTiles({ phoneTel }: WhatsAppPerkTilesProps) {
  const { openEnquiry } = useModal();

  return (
    <div className="grid grid-cols-2 gap-3.5">
      {ENQUIRY_TILES.map((tile) => (
        <button
          key={tile.label}
          type="button"
          onClick={() => openEnquiry({ label: 'Topic', value: tile.label })}
          className={TILE_CLASS}
        >
          <TileBody icon={tile.icon} label={tile.label} />
        </button>
      ))}
      <a href={`tel:${phoneTel}`} className={TILE_CLASS}>
        <TileBody icon={<Phone size={17} />} label="Travel Consultation" />
      </a>
    </div>
  );
}
