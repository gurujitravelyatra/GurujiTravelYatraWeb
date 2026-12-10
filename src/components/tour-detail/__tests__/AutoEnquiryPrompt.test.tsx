import { act, fireEvent, render, screen } from '@testing-library/react';

import { ModalProvider, useModal } from '@/components/modals/modal-context';
import { AUTO_ENQUIRY_DELAY_MS, AUTO_ENQUIRY_RETRY_MS, ENQUIRY_POPUP_SEEN_KEY } from '@/lib/auto-enquiry';
import { AutoEnquiryPrompt } from '../AutoEnquiryPrompt';

/** Shows what the shared popup state holds, and offers the page's own "Plan This Trip" + a close button. */
function Probe() {
  const { modal, openEnquiry, close } = useModal();
  return (
    <>
      <p data-testid="modal">{modal ? `${modal.variant}|${modal.context?.label}|${modal.context?.value}|${modal.context?.tourSlug}` : 'closed'}</p>
      <button type="button" onClick={() => openEnquiry({ label: 'Package', value: 'Kashmir', tourSlug: 'kashmir' })}>
        Plan This Trip
      </button>
      <button type="button" onClick={close}>
        Close popup
      </button>
      <input aria-label="Search" />
    </>
  );
}

function renderPage(slug = 'kashmir', name = 'Kashmir') {
  return render(
    <ModalProvider>
      <AutoEnquiryPrompt tourName={name} tourSlug={slug} />
      <Probe />
    </ModalProvider>
  );
}

const state = () => screen.getByTestId('modal').textContent;
const advance = (ms: number) => act(() => jest.advanceTimersByTime(ms));

describe('AutoEnquiryPrompt (Round 9, Part 2)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.sessionStorage.clear();
  });
  afterEach(() => {
    jest.useRealTimers();
    document.body.innerHTML = '';
  });

  it('opens the enquiry popup once, after the delay, with the tour chip filled in', () => {
    renderPage();
    advance(AUTO_ENQUIRY_DELAY_MS - 100);
    expect(state()).toBe('closed');
    advance(100);
    expect(state()).toBe('enquiry|Package|Kashmir|kashmir');
    expect(window.sessionStorage.getItem(ENQUIRY_POPUP_SEEN_KEY)).toBe('auto');
  });

  it('does not open again after it was closed, on this or another tour page in the same session', () => {
    const first = renderPage();
    advance(AUTO_ENQUIRY_DELAY_MS);
    fireEvent.click(screen.getByRole('button', { name: 'Close popup' }));
    expect(state()).toBe('closed');
    advance(AUTO_ENQUIRY_DELAY_MS * 3);
    expect(state()).toBe('closed');
    first.unmount();

    renderPage('bali', 'Bali');
    advance(AUTO_ENQUIRY_DELAY_MS * 2);
    expect(state()).toBe('closed');
  });

  it('never opens when the visitor already opened the popup themselves', () => {
    renderPage();
    advance(1000);
    fireEvent.click(screen.getByRole('button', { name: 'Plan This Trip' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close popup' }));
    advance(AUTO_ENQUIRY_DELAY_MS * 2);
    expect(state()).toBe('closed');
  });

  it('never opens after an enquiry was submitted this session', () => {
    window.sessionStorage.setItem(ENQUIRY_POPUP_SEEN_KEY, 'submitted');
    renderPage();
    advance(AUTO_ENQUIRY_DELAY_MS * 2);
    expect(state()).toBe('closed');
  });

  it('waits while the all-photos view / lightbox is open, then opens once it closes', () => {
    renderPage();
    const lightbox = document.createElement('div');
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    document.body.appendChild(lightbox);
    advance(AUTO_ENQUIRY_DELAY_MS + AUTO_ENQUIRY_RETRY_MS * 5);
    expect(state()).toBe('closed');
    lightbox.remove();
    advance(AUTO_ENQUIRY_RETRY_MS);
    expect(state()).toBe('enquiry|Package|Kashmir|kashmir');
  });

  it('waits while the visitor is typing in a field', () => {
    renderPage();
    screen.getByRole('textbox', { name: 'Search' }).focus();
    advance(AUTO_ENQUIRY_DELAY_MS + AUTO_ENQUIRY_RETRY_MS * 3);
    expect(state()).toBe('closed');
    screen.getByRole('textbox', { name: 'Search' }).blur();
    advance(AUTO_ENQUIRY_RETRY_MS);
    expect(state()).toMatch(/^enquiry/);
  });

  it('waits while the tab is hidden', () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    renderPage();
    advance(AUTO_ENQUIRY_DELAY_MS * 2);
    expect(state()).toBe('closed');
    visibility.mockReturnValue('visible');
    advance(AUTO_ENQUIRY_RETRY_MS);
    expect(state()).toMatch(/^enquiry/);
    visibility.mockRestore();
  });

  it('leaving the page before the delay cancels it', () => {
    const view = renderPage();
    advance(AUTO_ENQUIRY_DELAY_MS / 2);
    view.unmount();
    advance(AUTO_ENQUIRY_DELAY_MS);
    expect(window.sessionStorage.getItem(ENQUIRY_POPUP_SEEN_KEY)).toBeNull();
  });

  it('still works when sessionStorage throws (opens, at most once per page)', () => {
    const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderPage();
    advance(AUTO_ENQUIRY_DELAY_MS);
    expect(state()).toMatch(/^enquiry/);
    get.mockRestore();
    set.mockRestore();
  });
});
