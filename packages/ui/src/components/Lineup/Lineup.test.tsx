import { render, screen } from '@testing-library/react';
import { lineup } from '../../fixtures';
import { Lineup } from './Lineup';

describe('Lineup', () => {
  it('separa titulares y suplentes y marca al capitán', () => {
    render(
      <Lineup
        title="Platzi FC"
        starters={lineup.filter((l) => l.isStarter)}
        bench={lineup.filter((l) => !l.isStarter)}
        labels={{ starters: 'Titulares', bench: 'Suplentes', captain: 'Capitán' }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Platzi FC' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Titulares' })).toHaveTextContent('Leo Ortega');
    expect(screen.getByRole('list', { name: 'Suplentes' })).toHaveTextContent('Hugo Peña');
    expect(screen.getByText('Capitán')).toBeInTheDocument();
  });
});
