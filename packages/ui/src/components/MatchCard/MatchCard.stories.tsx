import type { Meta, StoryObj } from '@storybook/react-vite';
import { finishedMatch, scheduledMatch } from '../../fixtures';
import { MatchCard } from './MatchCard';

const meta = { title: 'Datos/MatchCard', component: MatchCard } satisfies Meta<typeof MatchCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Terminado: Story = { args: { match: finishedMatch, href: '#', dateLabel: 'dom 4 oct · 18:30', statusLabel: 'Final' } };
export const Programado: Story = { args: { match: scheduledMatch, href: '#', dateLabel: 'sáb 12 dic · 18:30', statusLabel: 'Programado' } };
