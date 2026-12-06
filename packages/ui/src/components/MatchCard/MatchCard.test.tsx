import { render, screen } from '@testing-library/react';
import { finishedMatch, scheduledMatch } from '../../fixtures';
import { MatchCard } from './MatchCard';

describe('MatchCard', () => {
  it('muestra el marcador de un partido terminado y enlaza al Match Center', () => {
    render(<MatchCard match={finishedMatch} href="/partidos/2026-27/x" dateLabel="dom 4 oct" statusLabel="Final" />);
    expect(screen.getByText('2 – 1')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/partidos/2026-27/x');
  });

  it('muestra la fecha de un partido programado', () => {
    render(<MatchCard match={scheduledMatch} href="/x" dateLabel="sáb 12 dic · 18:30" statusLabel="Programado" />);
    expect(screen.getByText('sáb 12 dic · 18:30')).toBeInTheDocument();
    expect(screen.queryByText(/–/)).not.toBeInTheDocument();
  });

  it('muestra la jornada con la etiqueta traducida que recibe', () => {
    render(<MatchCard match={finishedMatch} href="/x" dateLabel="Oct 4" statusLabel="Full time" roundLabel="Matchday 5" />);
    expect(screen.getByText(/Matchday 5/)).toBeInTheDocument();
    expect(screen.queryByText(/\bJ\d/)).not.toBeInTheDocument();
  });
});
