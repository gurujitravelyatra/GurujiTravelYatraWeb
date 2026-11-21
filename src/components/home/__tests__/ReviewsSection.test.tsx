import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { ReviewsSection } from '../ReviewsSection';
import { SAMPLE_REVIEWS } from '@/server/reviews/test-support/sample-reviews';
import { avatarColourFor, type Review } from '@/lib/reviews';

/** jsdom lays nothing out, so "is the text cut off?" is faked: the long sample texts report more height than four lines. */
function fakeClamping() {
  const scroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight');
  const client = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.dataset?.testid === 'review-text' ? ((this.textContent ?? '').length > 120 ? 140 : 40) : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.dataset?.testid === 'review-text' ? 80 : 0;
    },
  });
  return () => {
    if (scroll) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', scroll);
    if (client) Object.defineProperty(HTMLElement.prototype, 'clientHeight', client);
  };
}

async function openFirstReview() {
  const card = screen.getAllByTestId('review-card')[0];
  await waitFor(() => expect(within(card).getByRole('button', { name: /Read more/ })).toBeInTheDocument());
  fireEvent.click(within(card).getByRole('button', { name: /Read more/ }));
  return screen.getByTestId('review-dialog');
}

describe('Round 5, Part 6 — Reviews section', () => {
  let restore: () => void;
  beforeEach(() => {
    restore = fakeClamping();
  });
  afterEach(() => restore());

  it('renders nothing at all when there are no reviews', () => {
    const { container } = render(<ReviewsSection reviews={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows one card per review with the heading, stars, photo alt text and reviewer, and a View All link to /reviews', () => {
    render(<ReviewsSection reviews={SAMPLE_REVIEWS} />);

    expect(screen.getByRole('heading', { name: 'Reviews' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View All/i })).toHaveAttribute('href', '/reviews');
    const cards = screen.getAllByTestId('review-card');
    expect(cards).toHaveLength(SAMPLE_REVIEWS.length);
    expect(cards[0]).toHaveClass('w-[257px]', 'h-[360px]', 'rounded-[20px]');

    const first = within(cards[0]);
    expect(first.getByRole('img', { name: 'Rated 5 out of 5' })).toBeInTheDocument();
    const photo = first.getByAltText("Photo from Sample Reviewer 1's Sample trip trip");
    expect(photo).toHaveAttribute('loading', 'lazy');
    expect(first.getByText('Sample Reviewer 1')).toHaveClass('truncate');
    expect(within(cards[3]).getByRole('img', { name: 'Rated 3 out of 5' })).toBeInTheDocument();
    expect(screen.getByTestId('section-reviews')).toHaveClass('font-marketing');
  });

  it('a review without a photo gets the cream quote block, and no picture at all', () => {
    render(<ReviewsSection reviews={SAMPLE_REVIEWS} />);
    const second = screen.getAllByTestId('review-card')[1];
    expect(within(second).getByTestId('review-no-photo')).toHaveClass('bg-redux-cream', 'h-[163px]');
    expect(within(second).queryByRole('img', { name: /Photo from/ })).not.toBeInTheDocument();
  });

  it('shows the CRM initial in the avatar circle on a colour that is stable for the name', () => {
    render(<ReviewsSection reviews={SAMPLE_REVIEWS} />);
    const second = screen.getAllByTestId('review-card')[1];
    const initial = within(second).getByText('S');
    expect(initial).toHaveStyle({ backgroundColor: avatarColourFor('Sample Reviewer 2') });
    expect(avatarColourFor('Sample Reviewer 2')).toBe(avatarColourFor('Sample Reviewer 2'));
  });

  it('shows "Read more..." only where the text is cut off; it opens the full review, and Esc and the close button close it', async () => {
    render(<ReviewsSection reviews={SAMPLE_REVIEWS} />);
    const cards = screen.getAllByTestId('review-card');
    await waitFor(() => expect(within(cards[0]).getByRole('button', { name: /Read more/ })).toBeInTheDocument());
    expect(within(cards[1]).queryByRole('button', { name: /Read more/ })).not.toBeInTheDocument();

    const dialog = await openFirstReview();
    expect(dialog).toHaveAttribute('open');
    expect(within(dialog).getByText(SAMPLE_REVIEWS[0].text)).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'Rated 5 out of 5' })).toBeInTheDocument();

    // Esc fires the dialog's `cancel` event.
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    await waitFor(() => expect(screen.queryByTestId('review-dialog')).not.toBeInTheDocument());

    await openFirstReview();
    fireEvent.click(screen.getByRole('button', { name: 'Close review' }));
    await waitFor(() => expect(screen.queryByTestId('review-dialog')).not.toBeInTheDocument());
  });

  it('a click on the backdrop (the dialog element itself, outside its box) closes it; a click inside does not', async () => {
    render(<ReviewsSection reviews={SAMPLE_REVIEWS} />);
    const dialog = await openFirstReview();

    fireEvent.click(within(dialog).getByText(SAMPLE_REVIEWS[0].text));
    expect(screen.getByTestId('review-dialog')).toBeInTheDocument();
    fireEvent.click(dialog);
    await waitFor(() => expect(screen.queryByTestId('review-dialog')).not.toBeInTheDocument());
  });

  it('the review window shows every photo of a review with several', async () => {
    render(<ReviewsSection reviews={SAMPLE_REVIEWS} />);
    const dialog = await openFirstReview();
    expect(SAMPLE_REVIEWS[0].photos).toHaveLength(3);
    const more = within(dialog).getByRole('list', { name: 'More photos' });
    expect(within(more).getAllByRole('img')).toHaveLength(2);
  });

  it('clamps an out-of-range rating to 1-5 stars', () => {
    const odd: Review = { ...SAMPLE_REVIEWS[1], id: 'odd', rating: 9 };
    render(<ReviewsSection reviews={[odd]} />);
    expect(screen.getByRole('img', { name: 'Rated 5 out of 5' })).toBeInTheDocument();
  });
});
