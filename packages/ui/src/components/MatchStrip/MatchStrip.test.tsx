import { render, screen } from '@testing-library/react';
import { finishedMatch, scheduledMatch } from '../../fixtures';
import { MatchStrip } from './MatchStrip';

describe('MatchStrip', () => {
  it('es una región con el próximo partido y el último resultado', () => {
    render(
      <MatchStrip
        labels={{ title: 'Partidos', next: 'Próximo partido', last: 'Último resultado' }}
        next={{ match: scheduledMatch, href: '/a', dateLabel: 'sáb 12 dic', statusLabel: 'Programado' }}
        last={{ match: finishedMatch, href: '/b', dateLabel: 'dom 4 oct', statusLabel: 'Final' }}
      />,
    );
    const region = screen.getByRole('region', { name: 'Partidos' });
    expect(region).toHaveTextContent('Próximo partido');
    expect(region).toHaveTextContent('2 – 1');
  });
});
