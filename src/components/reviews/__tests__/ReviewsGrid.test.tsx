import { act, fireEvent, render, screen } from '@testing-library/react';

import { SAMPLE_REVIEWS } from '@/server/reviews/test-support/sample-reviews';

import { ReviewsGrid } from '../ReviewsGrid';

/** Round 6, Part 3 — the /reviews grid's "Load more". `fetch` is a Jest mock. */

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function page(reviews: typeof SAMPLE_REVIEWS, nextCursor: string | null) {
  return { ok: true, status: 200, json: async () => ({ data: { reviews, nextCursor } }) } as Response;
}

describe('ReviewsGrid', () => {
  it('lays the cards out 1 / 2 / 3 / 4 across, filling their column', () => {
    render(<ReviewsGrid initialReviews={SAMPLE_REVIEWS.slice(0, 4)} initialCursor={null} />);
    expect(screen.getByTestId('reviews-grid')).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3', 'xl:grid-cols-4');
    expect(screen.getAllByTestId('review-card')[0]).toHaveClass('w-full', 'h-[360px]', 'rounded-[20px]');
    expect(screen.queryByRole('button', { name: 'Load more reviews' })).not.toBeInTheDocument();
  });

  it('"Load more" adds the next page, moves focus to the first new card, and goes away on the last page', async () => {
    fetchMock
      .mockResolvedValueOnce(page(SAMPLE_REVIEWS.slice(4, 8), '8'))
      .mockResolvedValueOnce(page(SAMPLE_REVIEWS.slice(8, 10), null));
    render(<ReviewsGrid initialReviews={SAMPLE_REVIEWS.slice(0, 4)} initialCursor="4" />);

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Load more reviews' })));
    expect(fetchMock).toHaveBeenLastCalledWith('/api/reviews?cursor=4');
    expect(screen.getAllByTestId('review-card')).toHaveLength(8);
    expect(document.activeElement).toBe(screen.getAllByRole('listitem')[4]);

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Load more reviews' })));
    expect(fetchMock).toHaveBeenLastCalledWith('/api/reviews?cursor=8');
    expect(screen.getAllByTestId('review-card')).toHaveLength(10);
    expect(screen.queryByRole('button', { name: 'Load more reviews' })).not.toBeInTheDocument();
  });

  it('a failed load says so and keeps the button for another try', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 502, json: async () => ({}) } as Response);
    render(<ReviewsGrid initialReviews={SAMPLE_REVIEWS.slice(0, 4)} initialCursor="4" />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Load more reviews' })));
    expect(screen.getByRole('alert')).toHaveTextContent('We could not load more reviews just now');
    expect(screen.getByRole('button', { name: 'Load more reviews' })).toBeEnabled();
    expect(screen.getAllByTestId('review-card')).toHaveLength(4);
  });
});
