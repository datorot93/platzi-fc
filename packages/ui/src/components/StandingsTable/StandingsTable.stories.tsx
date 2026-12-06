import type { Meta, StoryObj } from '@storybook/react-vite';
import { standingRows } from '../../fixtures';
import { StandingsTable } from './StandingsTable';

const headers = {
  position: 'Pos.', team: 'Equipo', played: 'PJ', won: 'PG', drawn: 'PE', lost: 'PP',
  goalsFor: 'GF', goalsAgainst: 'GC', goalDiff: 'DG', points: 'Pts', form: 'Forma',
};
const meta = { title: 'Datos/StandingsTable', component: StandingsTable } satisfies Meta<typeof StandingsTable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Completa: Story = { args: { rows: standingRows, caption: 'Liga Nacional 2026/27', headers } };
export const Resumida: Story = { args: { rows: standingRows.slice(0, 5), caption: 'Clasificación', headers, compact: true } };
