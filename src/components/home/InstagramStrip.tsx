import { Instagram } from 'lucide-react';

import type { CrmInstagramPost } from '@/server/crm/types';
import { PhotoPlaceholder } from '@/components/ui/photo-placeholder';

import { Reveal } from './Reveal';
import { RowFade } from './RowFade';

export interface InstagramStripProps {
  /** Resolved from `site.settings.instagramUrl` with a static fallback — see `resolveSiteContact` (the same link as the footer). */
  instagramUrl: string;
  /** Round 10: `GET /public/instagram-posts?limit=12`. */
  posts: readonly CrmInstagramPost[];
}

/** Round 10: at most 8 tiles (two rows of four on desktop). */
export const INSTAGRAM_MAX_TILES = 8;

/** Pulls the handle out of a `instagram.com/<handle>/` URL for the "@handle" heading, without inventing one if the shape is unexpected. */
function instagramHandleFromUrl(url: string): string {
  const match = /instagram\.com\/([^/]+)/i.exec(url);
  return match ? match[1] : 'gurujitravelyatra';
}

/** Only real Instagram post links (https, instagram.com) are rendered as links. */
export function isInstagramPostUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && /(^|\.)instagram\.com$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Round 10, section 6: the real Instagram posts from the CRM replace the
 * decorative postcards. Each tile is the post's cover image (4:5, cropped to
 * fill, rounded like the other cards) with a small Instagram icon in a
 * corner and the caption as alt text, linking to the post in a new tab. No
 * Instagram embed script and no tracking.
 *
 * Desktop: a grid of four per row, at most eight tiles. Phones: one
 * horizontal row with snap. A "Follow us on Instagram" button opens the
 * profile (the footer's link). No posts (or the CRM endpoint missing or
 * down): the section is not rendered at all.
 */
export function InstagramStrip({ instagramUrl, posts }: InstagramStripProps) {
  const tiles = posts.filter((post) => isInstagramPostUrl(post.postUrl)).slice(0, INSTAGRAM_MAX_TILES);
  if (tiles.length === 0) return null;
  const handle = instagramHandleFromUrl(instagramUrl);

  return (
    <section data-testid="section-12-instagram" className="bg-redux-cream px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-[1320px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal>
            <h2 className="font-redux-display text-4xl font-medium tracking-tight text-stone-900 sm:text-5xl">
              {/*
                Round 5, Part 4: the handle opens the Instagram profile. Looks
                exactly as before (inherits colour, no underline, no hover
                change); only the pointer and a keyboard focus ring are added.
              */}
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="instagram-handle-link"
                className="cursor-pointer rounded-md text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-4 focus-visible:ring-offset-redux-cream"
              >
                <em className="italic text-redux-crimson">@</em>
                {handle}
              </a>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2.5 text-sm font-bold text-stone-800 transition-all duration-300 hover:-translate-y-0.5 hover:border-redux-crimson hover:bg-redux-crimson hover:text-white"
            >
              <Instagram size={16} aria-hidden="true" />
              Follow us on Instagram
            </a>
          </Reveal>
        </div>

        <RowFade>
          <ul
            role="list"
            aria-label="Instagram posts"
            data-testid="instagram-row"
            className="no-scrollbar mt-10 list-none max-md:-mx-4 max-md:mt-6 max-md:flex max-md:snap-x max-md:snap-proximity max-md:scroll-px-4 max-md:gap-3.5 max-md:overflow-x-auto max-md:overscroll-x-contain max-md:px-4 max-md:pb-2 max-md:[-webkit-overflow-scrolling:touch] max-md:sm:-mx-6 max-md:sm:scroll-px-6 max-md:sm:px-6 md:grid md:grid-cols-4 md:gap-4"
          >
            {tiles.map((post, index) => (
              <li key={post.id} className="max-md:w-[clamp(180px,58vw,240px)] max-md:flex-none max-md:snap-start">
                <a
                  href={post.postUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="instagram-tile"
                  className="group relative block aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-white shadow-[0_20px_50px_-30px_rgba(28,25,23,0.25)] outline-none transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_35px_70px_-30px_rgba(127,18,22,0.45)] focus-visible:ring-2 focus-visible:ring-redux-crimson focus-visible:ring-offset-2"
                >
                  <PhotoPlaceholder
                    photoKey={post.id}
                    imageUrl={post.coverImageUrl}
                    alt={post.caption || `Instagram post ${index + 1} from @${handle}`}
                    priority={index < 2}
                    sizes="(min-width: 1320px) 320px, (min-width: 768px) 25vw, 240px"
                    widths={[320, 480, 720]}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <span aria-hidden="true" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-redux-crimson shadow">
                    <Instagram size={16} />
                  </span>
                  <span className="sr-only"> (opens Instagram in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </RowFade>
      </div>
    </section>
  );
}
