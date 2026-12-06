import type { Meta, StoryObj } from '@storybook/react-vite';
import { sections } from '../../stories/fixtures';
import { MobileNav } from './MobileNav';

const meta = {
  title: 'Navegación/MobileNav',
  component: MobileNav,
  decorators: [(Story) => <div className="relative min-h-96 bg-brand-navy p-4"><Story /></div>],
  globals: { viewport: { value: 'mobile1' } },
} satisfies Meta<typeof MobileNav>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { sections, label: 'Menú', openLabel: 'Abrir menú', closeLabel: 'Cerrar menú' },
};
