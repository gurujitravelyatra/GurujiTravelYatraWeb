import { fireEvent, render, screen } from '@testing-library/react';

import { FeatureBoxRow } from '../FeatureBoxRow';

const ITEMS = [
  { key: 'a', icon: <span />, title: 'Curated Yatras', description: 'One' },
  { key: 'b', icon: <span />, title: 'Pure Veg Meals', description: 'Two' },
  { key: 'c', icon: <span />, title: 'Safe & Comfortable', description: 'Three' },
];

describe('FeatureBoxRow (round 4, parts 4 and 10c)', () => {
  it('is a labelled list: a snapping scroll row below 768px, the given grid from 768px up', () => {
    render(<FeatureBoxRow items={ITEMS} label="Why travel with GTY" desktopGridClassName="md:grid-cols-2 lg:grid-cols-5" />);
    const row = screen.getByRole('list', { name: 'Why travel with GTY' });
    expect(row).toHaveClass('flex', 'overflow-x-auto', 'snap-x', 'snap-mandatory', 'no-scrollbar', 'scroll-px-4', '-mx-4', 'px-4');
    expect(row).toHaveClass('md:grid', 'md:overflow-visible', 'md:grid-cols-2', 'lg:grid-cols-5');
    expect(screen.getAllByTestId('feature-box')).toHaveLength(3);
    expect(screen.getByText('Pure Veg Meals')).toBeVisible();
  });

  it('shows one dot per box, the first active, and a dot scrolls its box into view', () => {
    render(<FeatureBoxRow items={ITEMS} label="Boxes" desktopGridClassName="md:grid-cols-3" />);
    const dots = screen.getAllByRole('button', { name: /^Show / });
    expect(dots).toHaveLength(3);
    expect(dots[0]).toHaveAttribute('aria-current', 'true');
    const row = screen.getByRole('list', { name: 'Boxes' });
    row.scrollTo = jest.fn();
    fireEvent.click(screen.getByRole('button', { name: 'Show Safe & Comfortable' }));
    expect(row.scrollTo).toHaveBeenCalled();
  });
});
