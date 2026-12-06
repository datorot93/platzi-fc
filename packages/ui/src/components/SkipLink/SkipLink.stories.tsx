import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkipLink } from './SkipLink';

const meta = { title: 'Base/SkipLink', component: SkipLink } satisfies Meta<typeof SkipLink>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Pulsa Tab dentro del canvas para verlo. */
export const Default: Story = { args: { children: 'Saltar al contenido' } };
