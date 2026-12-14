import { render, screen, within } from '@testing-library/react';

import type { CrmInstagramPost } from '@/server/crm/types';

import { INSTAGRAM_MAX_TILES, InstagramStrip, isInstagramPostUrl } from '../InstagramStrip';

const PROFILE = 'https://www.instagram.com/gurujitravelyatra/';
const post = (id: string, extra: Partial<CrmInstagramPost> = {}): CrmInstagramPost => ({
  id,
  postUrl: `https://www.instagram.com/p/${id}/`,
  coverImageUrl: `https://media.gurujitravelyatra.com/instagram/${id}.webp`,
  caption: `Caption ${id}`,
  ...extra,
});

describe('Round 10, section 6 — Instagram posts', () => {
  it('links "@gurujitravelyatra" to the profile in a new tab, keeping the heading look (Round 5, Part 4)', () => {
    render(<InstagramStrip instagramUrl={PROFILE} posts={[post('a')]} />);
    const heading = screen.getByRole('heading', { name: /^@\s*gurujitravelyatra$/ });
    const link = screen.getByRole('link', { name: /^@\s*gurujitravelyatra$/ });
    expect(heading).toContainElement(link);
    expect(link).toHaveAttribute('href', PROFILE);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveClass('cursor-pointer', 'text-inherit', 'no-underline');
  });

  it('renders each post as a 4:5 tile linking to the post in a new tab, caption as alt, Instagram icon', () => {
    render(<InstagramStrip instagramUrl={PROFILE} posts={[post('a'), post('b', { caption: '' })]} />);
    const tiles = screen.getAllByTestId('instagram-tile');
    expect(tiles).toHaveLength(2);
    expect(tiles[0]).toHaveAttribute('href', 'https://www.instagram.com/p/a/');
    expect(tiles[0]).toHaveAttribute('target', '_blank');
    expect(tiles[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(tiles[0]).toHaveClass('aspect-[4/5]', 'overflow-hidden');
    expect(within(tiles[0]).getByRole('img')).toHaveAttribute('alt', 'Caption a');
    expect(within(tiles[1]).getByRole('img')).toHaveAttribute('alt', 'Instagram post 2 from @gurujitravelyatra');
    expect(tiles[0].querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('list', { name: 'Instagram posts' })).toHaveClass('md:grid-cols-4', 'max-md:snap-x', 'max-md:overflow-x-auto');
    expect(screen.getByRole('link', { name: 'Follow us on Instagram' })).toHaveAttribute('href', PROFILE);
    expect(document.querySelector('script')).toBeNull();
  });

  it('shows at most 8, drops non-Instagram links, and hides the section with no posts', () => {
    render(<InstagramStrip instagramUrl={PROFILE} posts={[...Array.from({ length: 10 }, (_, i) => post(String(i))), post('x', { postUrl: 'javascript:alert(1)' })]} />);
    expect(screen.getAllByTestId('instagram-tile')).toHaveLength(INSTAGRAM_MAX_TILES);
    expect(isInstagramPostUrl('https://evil.example/instagram.com/p/1')).toBe(false);
    expect(isInstagramPostUrl('http://www.instagram.com/p/1/')).toBe(false);
    const { container } = render(<InstagramStrip instagramUrl={PROFILE} posts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
