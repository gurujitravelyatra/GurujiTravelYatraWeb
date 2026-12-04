import { fireEvent, render, screen, within } from '@testing-library/react';

import { fareTiers } from '@/lib/tour-detail';

import { FaresSection } from '../FaresSection';

/** Round 7, Part E — fare cards and the quick fare estimate. */

const price = (amount: number) => ({ amount, currency: 'INR' });
const WITH_CHILD = fareTiers([
  { label: 'Sleeper Train', note: 'per person', price: price(17499) },
  { label: '3AC Train', note: 'per person', price: price(19499) },
  { label: 'Sleeper Train ( 6 to 10 years child )', note: 'per person', price: price(13999) },
]);
const ADULT_ONLY = fareTiers([{ label: 'Standard', note: '', price: price(10000) }]);
const CHILD_ONLY = fareTiers([{ label: 'Kids ( 5 to 9 years child )', note: '', price: price(5000) }]);

const total = () => screen.getByTestId('fare-total').textContent?.replace(/\s/g, '');

describe('FaresSection', () => {
  it('shows a card per tier with an Adult / Child pill, the child age note, the price and "per person"; never a "most popular" tab', () => {
    render(<FaresSection tiers={WITH_CHILD} currency="INR" headingId="f" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Fares that fit every pocket');
    const cards = within(screen.getByTestId('fare-cards')).getAllByTestId('fare-card');
    expect(cards).toHaveLength(3);
    expect(cards.map((card) => within(card).getByTestId('fare-kind').textContent)).toEqual(['Adult', 'Adult', 'Child']);
    expect(within(cards[2]).getByText('6 to 10 years child')).toBeInTheDocument();
    expect(cards[0]).toHaveTextContent('17,499');
    expect(cards[0]).toHaveTextContent('per person');
    expect(screen.queryByText(/most popular/i)).not.toBeInTheDocument();
  });

  it('estimates from CRM prices only: 2 adults by default, steppers with limits, the class switch, and child fares', () => {
    render(<FaresSection tiers={WITH_CHILD} currency="INR" headingId="f" />);
    expect(screen.getByRole('group', { name: 'Adults (11+ yrs)' })).toBeInTheDocument();
    expect(total()).toContain('₹34,998');

    fireEvent.click(screen.getByRole('button', { name: 'Fewer adults' }));
    expect(total()).toContain('₹17,499');
    expect(screen.getByRole('button', { name: 'Fewer adults' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Fewer children' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'More children' }));
    expect(total()).toContain('₹31,498');

    fireEvent.click(screen.getByRole('radio', { name: '3AC Train' }));
    expect(screen.getByRole('radio', { name: '3AC Train' })).toHaveAttribute('aria-checked', 'true');
    // 3AC has no child fare in the CRM: the adult is counted, the child is "on enquiry".
    expect(total()).toContain('₹19,499');
    expect(screen.getByTestId('fare-total')).toHaveTextContent('+ child fare on enquiry');

    expect(screen.getByText(/Estimate only - final quote on enquiry\. Child fare applies to ages 6 to 10 years\./)).toBeInTheDocument();
  });

  it('with one adult tier and no child fares: no class switch, no children stepper', () => {
    render(<FaresSection tiers={ADULT_ONLY} currency="INR" headingId="f" />);
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Children/ })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Adults' })).toBeInTheDocument();
    expect(total()).toContain('₹20,000');
  });

  it('hides the calculator when there is no adult tier to add up', () => {
    render(<FaresSection tiers={CHILD_ONLY} currency="INR" headingId="f" />);
    expect(screen.getAllByTestId('fare-card')).toHaveLength(1);
    expect(screen.queryByTestId('fare-estimator')).not.toBeInTheDocument();
  });
});
