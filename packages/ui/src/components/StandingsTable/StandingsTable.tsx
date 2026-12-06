import clsx from 'clsx';
import type { StandingRow } from '@platzifc/types';
import { TeamCrest } from '../TeamCrest';

export interface StandingsTableProps {
  rows: StandingRow[];
  caption: string;
  headers: {
    position: string; team: string; played: string; won: string; drawn: string; lost: string;
    goalsFor: string; goalsAgainst: string; goalDiff: string; points: string; form: string;
  };
  /**
   * Textos de la forma (W/D/L del modelo): letra corta visible y palabra completa para lectores de pantalla,
   * más el orden de lectura. Sin ellos se muestran las letras tal cual.
   */
  formLabels?: Record<FormResult, { short: string; long: string }> & { order: string };
  /** Clasificación resumida (home): solo posición, equipo, jugados y puntos. */
  compact?: boolean;
}

type FormResult = 'W' | 'D' | 'L';
const isResult = (c: string): c is FormResult => c === 'W' || c === 'D' || c === 'L';

function Form({ form, labels }: { form: string; labels: StandingsTableProps['formLabels'] }) {
  if (!labels) return <>{form}</>;
  const results = [...form].filter(isResult);
  return (
    <>
      <span aria-hidden="true">{results.map((r) => labels[r].short).join('')}</span>
      <span className="sr-only">{`${results.map((r) => labels[r].long).join(', ')} (${labels.order})`}</span>
    </>
  );
}

type NumericKey = 'played' | 'won' | 'drawn' | 'lost' | 'goalsFor' | 'goalsAgainst' | 'goalDiff';
const FULL: NumericKey[] = ['played', 'won', 'drawn', 'lost', 'goalsFor', 'goalsAgainst', 'goalDiff'];
const COMPACT: NumericKey[] = ['played'];

export function StandingsTable({ rows, caption, headers, formLabels, compact = false }: StandingsTableProps) {
  const cols = compact ? COMPACT : FULL;
  return (
    // Región desplazable con teclado para que la tabla no rompa el reflow en móvil.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div role="region" aria-label={caption} tabIndex={0} className="relative overflow-x-auto rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-brand-navy">
      <table className="w-full min-w-max border-collapse text-sm">
        <caption className="bg-surface-alt px-3 py-2 text-left font-semibold">{caption}</caption>
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted">
            <th scope="col" className="px-3 py-2">{headers.position}</th>
            <th scope="col" className="px-3 py-2">{headers.team}</th>
            {cols.map((c) => (
              <th key={c} scope="col" className="px-2 py-2 text-right">{headers[c]}</th>
            ))}
            <th scope="col" className="px-3 py-2 text-right">{headers.points}</th>
            {!compact && <th scope="col" className="px-3 py-2">{headers.form}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.team.slug}
              aria-current={r.team.isOwnClub ? 'true' : undefined}
              className={clsx('border-b border-border last:border-0', r.team.isOwnClub && 'bg-brand-green/20 font-semibold')}
            >
              <td className="px-3 py-2 tabular-nums">{r.position}</td>
              <th scope="row" className="px-3 py-2 text-left font-medium">
                <span className="flex items-center gap-2">
                  <TeamCrest team={r.team} size={24} />
                  {r.team.name}
                </span>
              </th>
              {cols.map((c) => (
                <td key={c} className="px-2 py-2 text-right tabular-nums">{r[c]}</td>
              ))}
              <td className="px-3 py-2 text-right font-bold tabular-nums">{r.points}</td>
              {!compact && <td className="px-3 py-2 font-mono tracking-wider">{r.form ? <Form form={r.form} labels={formLabels} /> : null}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
