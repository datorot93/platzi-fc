import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumbs } from '../Breadcrumbs';
import { PagePlaceholder } from './PagePlaceholder';

const meta = { title: 'Páginas/PagePlaceholder', component: PagePlaceholder, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof PagePlaceholder>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: 'Calendario',
    description: 'Esta sección está en construcción.',
    breadcrumbs: (
      <Breadcrumbs
        label="Migas de pan"
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Partidos', href: '/partidos' },
          { label: 'Calendario', href: '/partidos/calendario' },
        ]}
      />
    ),
  },
};
