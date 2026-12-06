import type { Meta, StoryObj } from '@storybook/react-vite';
import { squadPlayer } from '../../fixtures';
import { PlayerCard } from './PlayerCard';

const meta = { title: 'Datos/PlayerCard', component: PlayerCard } satisfies Meta<typeof PlayerCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { player: squadPlayer, href: '#', positionLabel: 'Delantero' } };
