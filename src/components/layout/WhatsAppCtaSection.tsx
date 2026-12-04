import { Phone } from 'lucide-react';

import type { SiteContact } from '@/lib/site-contact';
import { Reveal } from '@/components/home/Reveal';
import { WhatsAppPerkTiles } from './WhatsAppPerkTiles';

export interface WhatsAppCtaSectionProps {
  contact: SiteContact;
}

/**
 * The standard WhatsApp mark: green (#25D366) speech bubble, white handset.
 * Decorative — the link around it carries the accessible name. Round 5,
 * Part 2: 65px (52px below 768px), inside the number block.
 */
const WHATSAPP_LOGO = (
  <svg viewBox="0 0 32 32" aria-hidden="true" data-testid="whatsapp-logo" className="block h-[52px] w-[52px] flex-none md:h-[65px] md:w-[65px]">
    <path
      fill="#25D366"
      d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.4L3 29l6.8-1.7c1.9 1 4 1.6 6.2 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3z"
    />
    <path
      fill="#fff"
      d="M23.3 21.2c-.3.9-1.8 1.7-2.5 1.8-.6.1-1.4.1-2.3-.2-3.6-1.2-6-4.7-6.2-4.9-.2-.3-1.5-2-1.5-3.9s1-2.8 1.3-3.2c.3-.4.7-.5 1-.5h.7c.2 0 .5 0 .8.6l1 2.4c.1.2.1.4 0 .6l-.4.7c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 1.7 1.3 2 1.4.2.1.4.1.6-.1l.9-1c.2-.2.4-.2.6-.1l2.3 1.1c.3.2.5.3.5.5.1.2.1.9-.4 1.6z"
    />
  </svg>
);

const WHATSAPP_ICON = (
  <svg viewBox="0 0 32 32" width="24" height="24" fill="currentColor" aria-hidden="true">
    <path d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.4L3 29l6.8-1.7c1.9 1 4 1.6 6.2 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3zm7.3 18.2c-.3.9-1.8 1.7-2.5 1.8-.6.1-1.4.1-2.3-.2-3.6-1.2-6-4.7-6.2-4.9-.2-.3-1.5-2-1.5-3.9s1-2.8 1.3-3.2c.3-.4.7-.5 1-.5h.7c.2 0 .5 0 .8.6l1 2.4c.1.2.1.4 0 .6l-.4.7c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 1.7 1.3 2 1.4.2.1.4.1.6-.1l.9-1c.2-.2.4-.2.6-.1l2.3 1.1c.3.2.5.3.5.5.1.2.1.9-.4 1.6z" />
  </svg>
);

const WHATSAPP_PREFILL = 'Hello, I want details about your tours.';

/** `https://wa.me/919099957658` -> `+91 90999 57658`; any other digit string is shown as `+<digits>`. */
export function whatsappDisplayNumber(whatsappUrl: string): string | null {
  const digits = /wa\.me\/(\d+)/.exec(whatsappUrl)?.[1];
  if (!digits) return null;
  const indian = /^91(\d{5})(\d{5})$/.exec(digits);
  return indian ? `+91 ${indian[1]} ${indian[2]}` : `+${digits}`;
}

/**
 * Round 5 (2026-11-21), Part 2 — the WhatsApp number block, replacing the
 * Round 4 logo above the heading and the plain phone line. Sizes are the
 * reference's (16px/24px line, 36px/40px bold number, 65px logo; 14px, 30px
 * and 52px below 768px), in Google Sans. The whole block is one link to
 * WhatsApp; the number shown is the one the link opens (the CRM's WhatsApp
 * number, or the existing fallback), falling back to the CRM phone if the
 * WhatsApp link has no number in it.
 *
 * Below 768px both lines shrink with the viewport when they would not fit
 * (the number is 8.4em wide, the line 15em; 140px is the gutters, card
 * padding, logo and gap at 360px), so the block never wraps at 360px.
 */
function WhatsAppNumberBlock({ contact }: { contact: SiteContact }) {
  const number = whatsappDisplayNumber(contact.whatsappUrl) ?? contact.phoneDisplay;
  return (
    <a
      href={`${contact.whatsappUrl}?text=${encodeURIComponent(WHATSAPP_PREFILL)}`}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="whatsapp-number-block"
      className="mt-5 flex w-max max-w-full items-center gap-2 rounded-2xl font-marketing text-black outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-4 focus-visible:ring-offset-redux-cream"
    >
      {WHATSAPP_LOGO}
      {/* Round 7: the link's name now includes its visible text (Lighthouse "label-content-name-mismatch"); this part is for screen readers only. */}
      <span className="sr-only">Chat with Guruji Travel Yatra on WhatsApp: </span>
      <span className="flex min-w-0 flex-col">
        <span className="whitespace-nowrap text-[min(14px,calc(6.6vw-9.3px))] font-normal leading-6 md:text-base">
          Don&#39;t wait any longer, Contact us!
        </span>
        <span className="whitespace-nowrap text-[min(30px,calc(11.9vw-16.7px))] font-bold leading-10 tabular-nums md:text-[36px]">
          {number}
        </span>
      </span>
    </a>
  );
}

/**
 * "Redux" redesign (brief §10, 2026-11-14) — the full-width WhatsApp CTA
 * card (heading, phone/WhatsApp CTAs, 4 perks).
 *
 * Round 3 (2026-11-17), Part 3: this is now the ONE contact box on the whole
 * site. It used to render on the home page only, while every other route
 * showed the older `BottomContactStrip` (a small white bar absolutely
 * positioned over the top of the footer). That strip is deleted;
 * `SiteShell` renders this section once, in normal flow directly above the
 * footer, for every route — so it cannot overlap the footer and no page
 * places it itself.
 *
 * Same round: the decorative script line "Journeys that stay forever" was
 * absolutely positioned at the card's top-left and sat on top of the green
 * WhatsApp icon. It is now in the normal flow, on its own line above the
 * icon, at every width. (Round 5, Part 2: that logo is now part of the
 * number block below the heading.)
 */
export function WhatsAppCtaSection({ contact }: WhatsAppCtaSectionProps) {
  return (
    // Round 7, Part C: `id="contact"` is the tour page mini navbar's "Contact" target; the scroll margin clears the floating navbar.
    <section id="contact" className="scroll-mt-[96px] bg-white px-4 py-16 pb-20 sm:px-6 sm:pb-28 lg:px-8">
      <Reveal>
        <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[2.5rem] border border-stone-200/80 bg-redux-cream shadow-[0_40px_80px_-45px_rgba(127,18,22,0.45)]">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 300"
            className="pointer-events-none absolute right-0 top-0 hidden h-full w-1/2 text-redux-crimson/10 lg:block"
          >
            <path
              d="M410 250C300 270 220 210 210 140 202 80 260 30 400 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="1 9"
              strokeLinecap="round"
            />
          </svg>
          <p aria-hidden="true" className="pointer-events-none absolute bottom-6 right-9 hidden rotate-2 font-redux-display text-2xl italic text-redux-crimson lg:block">
            We&#39;re here for you!
          </p>

          <div className="relative grid gap-10 p-6 sm:p-12 lg:grid-cols-[1.15fr_1fr] lg:items-center">
            <div>
              <p
                aria-hidden="true"
                className="pointer-events-none mb-7 origin-left -rotate-3 font-redux-display text-xl italic leading-tight text-redux-crimson/50 sm:text-2xl"
              >
                Journeys that stay forever
              </p>
              <h2 className="font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
                Let&#39;s Plan Your <em className="italic text-redux-crimson">Next Journey!</em>
              </h2>
              <p className="mt-3 text-[15px] font-medium text-redux-ink-mute">
                Chat with us on WhatsApp — itineraries, quotes &amp; answers in minutes.
              </p>
              <WhatsAppNumberBlock contact={contact} />
              <div className="mt-7 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href={contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-shine group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_18px_35px_-12px_rgba(37,211,102,0.55)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#1DA851]"
                >
                  {WHATSAPP_ICON}
                  Chat on WhatsApp
                </a>
                <a
                  href={`tel:${contact.phoneTel}`}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full border border-stone-300 bg-white px-6 py-3.5 text-[15px] font-bold text-stone-900 transition-all duration-300 hover:-translate-y-0.5 hover:border-redux-crimson/50 hover:text-redux-crimson"
                >
                  <Phone size={16} aria-hidden="true" />
                  Call Us
                </a>
              </div>
            </div>

            <WhatsAppPerkTiles phoneTel={contact.phoneTel} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}
