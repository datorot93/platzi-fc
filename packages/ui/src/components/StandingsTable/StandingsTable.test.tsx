import { render, screen, within } from '@testing-library/react';
import { standingRows } from '../../fixtures';
import { StandingsTable } from './StandingsTable';

const headers = {
  position: 'Pos.', team: 'Equipo', played: 'PJ', won: 'PG', drawn: 'PE', lost: 'PP',
  goalsFor: 'GF', goalsAgainst: 'GC', goalDiff: 'DG', points: 'Pts', form: 'Forma',
};

describe('StandingsTable', () => {
  it('es una tabla con caption y marca la fila del club', () => {
    render(<StandingsTable rows={standingRows} caption="Clasificación" headers={headers} />);
    const table = screen.getByRole('table', { name: 'Clasificación' });
    const own = within(table).getByRole('rowheader', { name: /Platzi FC/ }).closest('tr');
    expect(own).toHaveAttribute('aria-current', 'true');
    expect(within(table).getAllByRole('row')).toHaveLength(21);
  });

  it('en modo compacto solo muestra posición, equipo, jugados y puntos', () => {
    render(<StandingsTable rows={standingRows.slice(0, 5)} caption="Clasificación" headers={headers} compact />);
    expect(screen.queryByRole('columnheader', { name: 'PG' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Pts' })).toBeInTheDocument();
  });
});
