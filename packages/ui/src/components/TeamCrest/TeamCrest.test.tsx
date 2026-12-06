import { render, screen } from '@testing-library/react';
import { ownTeam } from '../../fixtures';
import { TeamCrest } from './TeamCrest';

describe('TeamCrest', () => {
  it('muestra las siglas si no hay escudo', () => {
    render(<TeamCrest team={ownTeam} />);
    expect(screen.getByText('PFC')).toBeInTheDocument();
  });

  it('pinta el escudo como imagen decorativa', () => {
    const { container } = render(<TeamCrest team={{ ...ownTeam, crestUrl: '/crests/platzi-fc.svg' }} />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });
});
