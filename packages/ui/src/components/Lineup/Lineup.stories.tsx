import type { Meta, StoryObj } from '@storybook/react-vite';
import { lineup } from '../../fixtures';
import { Lineup } from './Lineup';

const meta = { title: 'Datos/Lineup', component: Lineup } satisfies Meta<typeof Lineup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Platzi FC',
    starters: lineup.filter((l) => l.isStarter),
    bench: lineup.filter((l) => !l.isStarter),
    labels: { starters: 'Titulares', bench: 'Suplentes', captain: 'Capitán' },
  },
};
