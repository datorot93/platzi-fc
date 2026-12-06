import { render, screen } from '@testing-library/react';
import { squadPlayer } from '../../fixtures';
import { PlayerCard } from './PlayerCard';

describe('PlayerCard', () => {
  it('enlaza a la ficha y muestra dorsal, nombre y posición', () => {
    render(<PlayerCard player={squadPlayer} href="/plantilla/mateo-vega" positionLabel="Delantero" />);
    const link = screen.getByRole('link', { name: /Mateo Vega/ });
    expect(link).toHaveAttribute('href', '/plantilla/mateo-vega');
    expect(link).toHaveTextContent('9');
    expect(link).toHaveTextContent('Delantero');
  });
});
