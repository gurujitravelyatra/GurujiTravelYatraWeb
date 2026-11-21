import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { REVIEW_MESSAGES, REVIEW_PHOTO_MAX_BYTES } from '@/lib/review-form-rules';

import { ReviewForm } from '../ReviewForm';

/**
 * Round 6, Part 1 — the review form. `fetch` is a Jest mock: nothing is ever
 * sent anywhere. The Turnstile widget is a stand-in that "solves" itself
 * unless a test turns that off.
 */

let turnstileSolves = true;
jest.mock('@/components/modals/TurnstileWidget', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    TurnstileWidget: ({ onVerify }: { onVerify: (token: string) => void }) => {
      React.useEffect(() => {
        if (turnstileSolves) onVerify('test-turnstile-token');
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return <div data-testid="turnstile-widget-mock" />;
    },
  };
});

const TOKEN = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
const LONG_ENOUGH = 'A test review that is comfortably longer than thirty characters.';
const fetchMock = jest.fn();

beforeEach(() => {
  turnstileSolves = true;
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  // jsdom draws nothing: decoding "works", the canvas has no 2D context, so the photo is kept as chosen.
  (global as unknown as { createImageBitmap: unknown }).createImageBitmap = jest.fn(async () => ({ width: 4000, height: 3000, close: jest.fn() }));
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  window.scrollTo = jest.fn();
});
afterEach(() => jest.restoreAllMocks());

function renderForm() {
  return render(
    <ReviewForm token={TOKEN} tourName="Test Tour" firstName="Test" travelDates="1–5 Nov 2026" whatsappUrl="https://wa.me/910000000000" />
  );
}

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function fillValid() {
  fireEvent.click(screen.getByLabelText('5 stars, Excellent'));
  fireEvent.change(screen.getByRole('textbox', { name: /^Your review/ }), { target: { value: LONG_ENOUGH } });
  fireEvent.click(screen.getByRole('checkbox'));
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: /Send my review/ }));

function photoInput(): HTMLInputElement {
  return screen.getByLabelText(/Add photos/) as HTMLInputElement;
}

async function addFiles(files: File[]) {
  await act(async () => {
    fireEvent.change(photoInput(), { target: { files } });
  });
}

describe('Review form', () => {
  it('asks about the trip by name, prefills the first name, and shows five stars with their words', () => {
    renderForm();
    expect(screen.getByRole('heading', { level: 1, name: 'How was your Test Tour trip, Test?' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Name to show with your review/)).toHaveValue('Test');
    for (const word of ['Poor', 'Okay', 'Good', 'Very good', 'Excellent']) expect(screen.getByText(word)).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('an empty submit shows each required message, focuses the stars, and sends nothing', () => {
    renderForm();
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.rating)).toBeInTheDocument();
    expect(screen.getByText(REVIEW_MESSAGES.textRequired)).toBeInTheDocument();
    expect(screen.getByText(REVIEW_MESSAGES.consent)).toBeInTheDocument();
    expect(screen.getByLabelText('1 star, Poor')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('checks the name: required, and 2 to 40 characters', () => {
    renderForm();
    fillValid();
    const name = screen.getByLabelText(/Name to show/);
    fireEvent.change(name, { target: { value: '' } });
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.displayNameRequired)).toBeInTheDocument();
    expect(name).toHaveFocus();
    fireEvent.change(name, { target: { value: 'A' } });
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.displayNameLength)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('counts characters live and asks for at least 30, at most 1500', () => {
    renderForm();
    const counter = screen.getByTestId('review-text-counter');
    expect(counter).toHaveTextContent('0 / 1500 · at least 30');
    fireEvent.change(screen.getByRole('textbox', { name: /^Your review/ }), { target: { value: 'Ten chars!' } });
    expect(counter).toHaveTextContent('10 / 1500 · at least 30');
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.textShort)).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: /^Your review/ }), { target: { value: 'x'.repeat(1501) } });
    expect(counter).toHaveTextContent('1501 / 1500');
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.textLong)).toBeInTheDocument();
  });

  it('will not send without the consent tick', () => {
    renderForm();
    fillValid();
    fireEvent.click(screen.getByRole('checkbox'));
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.consent)).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('will not send before the security check has passed', () => {
    turnstileSolves = false;
    renderForm();
    fillValid();
    submit();
    expect(screen.getByText(REVIEW_MESSAGES.turnstile)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('adds photos as thumbnails, keeps at most 4, and each can be removed', async () => {
    renderForm();
    const files = Array.from({ length: 5 }, (_, i) => new File(['x'], `p${i + 1}.jpg`, { type: 'image/jpeg' }));
    await addFiles(files);
    const list = screen.getByRole('list', { name: 'Photos added' });
    expect(within(list).getAllByRole('img')).toHaveLength(4);
    expect(screen.getByText(REVIEW_MESSAGES.photoCount)).toBeInTheDocument();
    expect(photoInput()).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Remove photo 2 (p2.jpg)' }));
    expect(within(list).getAllByRole('img')).toHaveLength(3);
    expect(photoInput()).not.toBeDisabled();
  });

  it('names a wrong-type file and a file that is too large, and does not add them', async () => {
    renderForm();
    const big = new File(['x'], 'huge.heic', { type: 'image/heic' });
    Object.defineProperty(big, 'size', { value: REVIEW_PHOTO_MAX_BYTES + 1 });
    (global as unknown as { createImageBitmap: unknown }).createImageBitmap = jest.fn(async () => {
      throw new Error('cannot decode HEIC here');
    });
    await addFiles([new File(['x'], 'notes.pdf', { type: 'application/pdf' }), big]);
    expect(screen.getByText(`"notes.pdf" ${REVIEW_MESSAGES.photoType}`)).toBeInTheDocument();
    expect(screen.getByText(`"huge.heic" ${REVIEW_MESSAGES.photoSize}`)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Photos added' })).not.toBeInTheDocument();
  });

  it('sends once (even on a double click), with the contract fields and photos, then shows the thank-you screen', async () => {
    let finish: (value: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)));
    renderForm();
    fillValid();
    await addFiles([new File(['x'], 'trip.jpg', { type: 'image/jpeg' })]);
    const form = screen.getByRole('form', { name: 'Your review' });
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const button = screen.getByRole('button', { name: /Sending/ });
    expect(button).toBeDisabled();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/reviews');
    const body = init.body as FormData;
    expect(body.get('token')).toBe(TOKEN);
    expect(body.get('rating')).toBe('5');
    expect(body.get('displayName')).toBe('Test');
    expect(body.get('text')).toBe(LONG_ENOUGH);
    expect(body.get('consentToPublish')).toBe('true');
    expect(body.get('turnstileToken')).toBe('test-turnstile-token');
    expect((body.getAll('photos') as File[]).map((file) => file.name)).toEqual(['trip.jpg']);

    await act(async () => finish(jsonResponse(201, { data: { received: true } })));
    expect(await screen.findByTestId('review-sent')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Thank you!' })).toHaveFocus();
    expect(screen.getByText('Your review will appear after a quick check.')).toBeInTheDocument();
  });

  it('shows the CRM field errors under their fields, and lets the visitor try again', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { error: 'Some details need fixing.', fields: { text: ['Please write a little more.'] } }));
    renderForm();
    fillValid();
    submit();
    expect(await screen.findByText('Please write a little more.')).toBeInTheDocument();
    expect(screen.getByTestId('review-form-error')).toHaveTextContent('Some details need fixing.');
    await waitFor(() => expect(screen.getByRole('button', { name: /Send my review/ })).not.toBeDisabled());
  });

  it('a link used up meanwhile shows the "already sent" screen', async () => {
    fetchMock.mockResolvedValue(jsonResponse(410, { error: 'gone', reason: 'used' }));
    renderForm();
    fillValid();
    submit();
    expect(await screen.findByText('This review has already been sent')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Message us on WhatsApp/ })).toHaveAttribute('href', expect.stringContaining('https://wa.me/910000000000?text='));
  });
});
