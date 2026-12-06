import type { Meta, StoryObj } from '@storybook/react-vite';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { TopBar } from './TopBar';

const meta = { title: 'Layout/TopBar', component: TopBar, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof TopBar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Accesos rápidos',
    languageSwitcher: (
      <LanguageSwitcher
        current="es"
        label="Idioma"
        options={[
          { locale: 'es', label: 'Español', href: '/es' },
          { locale: 'en', label: 'English', href: '/en' },
        ]}
      />
    ),
    accountLink: { label: 'Mi cuenta', href: '/socios-aficionados/mi-cuenta' },
    shopLink: { label: 'Tienda', href: 'https://tienda.platzifc.com', external: true },
    ticketsLink: { label: 'Entradas', href: '/entradas' },
  },
};
