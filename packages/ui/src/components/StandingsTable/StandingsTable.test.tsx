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

  it('muestra la forma con letras traducidas y un texto completo para lectores de pantalla', () => {
    const formLabels = {
      W: { short: 'G', long: 'Ganado' },
      D: { short: 'E', long: 'Empatado' },
      L: { short: 'P', long: 'Perdido' },
      order: 'del más antiguo al más reciente',
    };
    render(<StandingsTable rows={standingRows.slice(0, 1)} caption="Clasificación" headers={headers} formLabels={formLabels} />);
    // standingRows[0].form = 'WWDLW'
    const cell = screen.getByText('GGEPG');
    expect(cell).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Ganado, Ganado, Empatado, Perdido, Ganado (del más antiguo al más reciente)')).toHaveClass('sr-only');
    expect(screen.queryByText('WWDLW')).not.toBeInTheDocument();
  });
});
