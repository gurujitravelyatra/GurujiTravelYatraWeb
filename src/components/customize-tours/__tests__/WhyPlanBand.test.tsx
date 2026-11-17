import { render, screen } from '@testing-library/react';

import { WhyPlanBand } from '../WhyPlanBand';

describe('Why Plan With Guruji (round 4, part 10c)', () => {
  it('uses the home heading treatment and four shared feature boxes', () => {
    render(<WhyPlanBand yearsExperience="8+" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Why Plan With Guruji');
    expect(screen.getByText('Guruji')).toHaveClass('italic', 'text-redux-crimson');
    expect(screen.getByText('Your Journey, Our Responsibility')).toBeInTheDocument();
    const row = screen.getByRole('list', { name: 'Why plan with Guruji' });
    expect(row).toHaveClass('lg:grid-cols-4', 'snap-x');
    for (const title of ['Personalized Itineraries', 'Best Price Guarantee', 'Trusted Travel Experts', '24/7 Support']) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    expect(screen.getByText('8+ years of planning yatras and holidays')).toBeInTheDocument();
  });

  it('never invents the years figure when the CRM has none', () => {
    render(<WhyPlanBand />);
    expect(screen.getByText('Years of planning yatras and holidays')).toBeInTheDocument();
  });
});
