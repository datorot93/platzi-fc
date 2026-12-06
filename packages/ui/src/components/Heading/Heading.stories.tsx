import type { Meta, StoryObj } from '@storybook/react-vite';
import { Heading } from './Heading';

const meta = { title: 'Base/Heading', component: Heading, args: { children: 'Primer equipo' } } satisfies Meta<typeof Heading>;
export default meta;
type Story = StoryObj<typeof meta>;

export const H1: Story = { args: { level: 1 } };
export const H2: Story = { args: { level: 2 } };
export const H3: Story = { args: { level: 3 } };
export const H4: Story = { args: { level: 4 } };
