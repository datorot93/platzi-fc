import type { Meta, StoryObj } from '@storybook/react-vite';
import { Container } from './Container';

const meta = { title: 'Base/Container', component: Container, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Container>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: <p className="bg-surface-alt p-4">Contenido limitado a max-w-7xl</p> },
};
