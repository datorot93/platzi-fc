import type { Meta, StoryObj } from '@storybook/react-vite';
import { ownTeam } from '../../fixtures';
import { TeamCrest } from './TeamCrest';

const meta = { title: 'Datos/TeamCrest', component: TeamCrest } satisfies Meta<typeof TeamCrest>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Siglas: Story = { args: { team: ownTeam, size: 64 } };
