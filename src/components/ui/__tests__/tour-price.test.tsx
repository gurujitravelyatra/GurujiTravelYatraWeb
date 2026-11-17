import { render } from '@testing-library/react';

import { TourPrice } from '../tour-price';

describe('TourPrice (round 4, part 1a)', () => {
  it('puts a thin space after the rupee sign and uses the marketing font with tabular figures', () => {
    const { container } = render(<TourPrice label="₹20,800" className="text-xl" />);
    const price = container.firstElementChild as HTMLElement;
    expect(price.textContent).toBe('₹ 20,800');
    expect(price).toHaveClass('font-marketing', 'font-bold', 'tabular-nums', 'text-xl');
  });

  it('leaves a non-rupee price untouched', () => {
    const { container } = render(<TourPrice label="USD 1,200" />);
    expect(container.textContent).toBe('USD 1,200');
  });
});
