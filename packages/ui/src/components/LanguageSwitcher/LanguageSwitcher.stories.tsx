import type { Meta, StoryObj } from '@storybook/react-vite';
import { LanguageSwitcher } from './LanguageSwitcher';

const meta = { title: 'Navegación/LanguageSwitcher', component: LanguageSwitcher } satisfies Meta<typeof LanguageSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    current: 'es',
    label: 'Idioma',
    options: [
      { locale: 'es', label: 'Español', href: '/es' },
      { locale: 'en', label: 'English', href: '/en' },
    ],
  },
};
