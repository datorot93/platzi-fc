import type { Meta, StoryObj } from '@storybook/react-vite';
import { sections } from '../../stories/fixtures';
import { MegaMenu } from './MegaMenu';

const meta = {
  title: 'Navegación/MegaMenu',
  component: MegaMenu,
  decorators: [(Story) => <div className="min-h-80 bg-brand-navy p-4"><Story /></div>],
} satisfies Meta<typeof MegaMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { sections, label: 'Navegación principal' } };
