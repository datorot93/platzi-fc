import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumbs } from './Breadcrumbs';

const meta = { title: 'Navegación/Breadcrumbs', component: Breadcrumbs } satisfies Meta<typeof Breadcrumbs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Migas de pan',
    items: [
      { label: 'Inicio', href: '/' },
      { label: 'Equipos', href: '/equipos' },
      { label: 'Primer equipo', href: '/equipos/primer-equipo' },
      { label: 'Plantilla', href: '/equipos/primer-equipo/plantilla' },
    ],
  },
};
