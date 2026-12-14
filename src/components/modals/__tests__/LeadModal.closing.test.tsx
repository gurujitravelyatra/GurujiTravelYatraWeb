import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { LeadModal } from '../LeadModal';

jest.mock('@/lib/leads/lead-api-client', () => ({ submitLeadRequest: jest.fn() }));
jest.mock('../TurnstileWidget');

/** Round 10, section 10 — closing the popup never silently throws away typed details. */

const context = { label: 'Package', value: 'Spiti Valley Circuit' };

describe('LeadModal closing rules', () => {
  it('Esc with nothing typed closes at once', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<LeadModal variant="enquiry" open context={context} onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Discard your details?')).not.toBeInTheDocument();
  });

  it('Esc after typing asks "Discard your details?"; Keep editing keeps the form, Discard closes', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<LeadModal variant="enquiry" open context={context} onClose={onClose} />);
    await user.type(screen.getByLabelText('Name *'), 'Asha');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog', { name: 'Discard your details?' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByText('Discard your details?')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Name *')).toHaveValue('Asha');

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('the X button always closes, even after typing', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(<LeadModal variant="enquiry" open context={context} onClose={onClose} />);
    await user.type(screen.getByLabelText('Name *'), 'Asha');
    await user.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Discard your details?')).not.toBeInTheDocument();
  });

  it('opening adds a history entry; Back closes when untyped and asks first when typed', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    const push = jest.spyOn(window.history, 'pushState');
    const { rerender } = render(<LeadModal variant="enquiry" open context={context} onClose={onClose} />);
    expect(push).toHaveBeenCalledWith(expect.objectContaining({ __gtyModal: true }), '');
    // jsdom never answers history.back() with a popstate: let the earlier tests' one-shot listeners expire (1s).
    await act(() => new Promise((resolve) => setTimeout(resolve, 1100)));

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<LeadModal variant="enquiry" open={false} context={context} onClose={onClose} />);
    rerender(<LeadModal variant="enquiry" open context={context} onClose={onClose} />);
    await user.type(screen.getByLabelText('Name *'), 'Asha');
    await act(() => new Promise((resolve) => setTimeout(resolve, 1100)));
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Discard your details?')).toBeInTheDocument();
    push.mockRestore();
  });
});
