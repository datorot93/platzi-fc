import type { Meta, StoryObj } from '@storybook/react-vite';
import { finishedMatch, scheduledMatch } from '../../fixtures';
import { MatchStrip } from './MatchStrip';

const meta = { title: 'Datos/MatchStrip', component: MatchStrip } satisfies Meta<typeof MatchStrip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    labels: { title: 'Partidos', next: 'Próximo partido', last: 'Último resultado' },
    next: { match: scheduledMatch, href: '#', dateLabel: 'sáb 12 dic · 18:30', statusLabel: 'Programado' },
    last: { match: finishedMatch, href: '#', dateLabel: 'dom 4 oct · 18:30', statusLabel: 'Final' },
  },
};
