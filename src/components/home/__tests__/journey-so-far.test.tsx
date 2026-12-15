import { render, screen, within } from '@testing-library/react';

import { WhyGtyBand } from '../WhyGtyBand';

/** Task 2 (2026-12-16): the "journey so far" card shows the CRM figures as given, with fixed lines under them. */
describe('WhyGtyBand "The journey so far" card', () => {
  it('shows each CRM figure with its label and fixed note', () => {
    render(<WhyGtyBand stats={{ happyTravellers: '10,000+', destinations: '10+', yearsExperience: '8+', showFiguresNote: false }} />);
    const card = screen.getByTestId('why-gty-stats');
    expect(card).toHaveTextContent('The journey so far');

    const rows = [
      ['happyTravellers', '10,000+', 'Happy Travellers', 'and counting'],
      ['destinations', '10+', 'Destinations', 'across India & beyond'],
      ['yearsExperience', '8+', 'Years of Experience', 'of trusted yatras'],
    ] as const;
    for (const [key, value, label, note] of rows) {
      const stat = within(card).getByTestId(`why-gty-stat-${key}`);
      expect(stat).toHaveTextContent(value);
      expect(stat).toHaveTextContent(label);
      expect(stat).toHaveTextContent(note);
    }
  });

  it('leaves out a figure the CRM has not set, and drops the connector for a single figure', () => {
    const { container } = render(<WhyGtyBand stats={{ destinations: '10+', showFiguresNote: false }} />);
    const card = screen.getByTestId('why-gty-stats');
    expect(within(card).queryByTestId('why-gty-stat-happyTravellers')).not.toBeInTheDocument();
    expect(within(card).queryByTestId('why-gty-stat-yearsExperience')).not.toBeInTheDocument();
    expect(within(card).getByTestId('why-gty-stat-destinations')).toHaveTextContent('10+');
    expect(container.querySelector('[data-testid="why-gty-stats"] > svg')).toBeNull();
  });
});
