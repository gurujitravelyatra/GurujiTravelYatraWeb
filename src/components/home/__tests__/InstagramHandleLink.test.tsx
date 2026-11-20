import { render, screen } from '@testing-library/react';

import { InstagramStrip } from '../InstagramStrip';

describe('Round 5, Part 4 — the postcards heading handle', () => {
  it('links "@gurujitravelyatra" to the Instagram profile in a new tab, keeping the heading look', () => {
    render(<InstagramStrip instagramUrl="https://www.instagram.com/gurujitravelyatra/" />);

    const heading = screen.getByRole('heading', { name: /^@\s*gurujitravelyatra$/ });
    const link = screen.getByRole('link', { name: /^@\s*gurujitravelyatra$/ });
    expect(heading).toContainElement(link);
    expect(link).toHaveAttribute('href', 'https://www.instagram.com/gurujitravelyatra/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    // Same appearance: inherits the heading colour, never underlined, no hover colour.
    expect(link).toHaveClass('cursor-pointer', 'text-inherit', 'no-underline', 'focus-visible:ring-2');
    expect(link.className).not.toMatch(/hover:/);
  });
});
