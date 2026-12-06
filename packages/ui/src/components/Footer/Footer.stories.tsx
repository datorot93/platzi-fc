import type { Meta, StoryObj } from '@storybook/react-vite';
import { sections } from '../../stories/fixtures';
import { Footer } from './Footer';

const meta = { title: 'Layout/Footer', component: Footer, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Footer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    sections,
    legal: [
      { label: 'Privacidad', href: '/legal/privacidad' },
      { label: 'Cookies', href: '/legal/cookies' },
    ],
    legalLabel: 'Legal',
    social: [
      { label: 'Instagram', href: '#', external: true },
      { label: 'YouTube', href: '#', external: true },
    ],
    socialLabel: 'Redes sociales',
    copyright: '© 2026 Platzi FC',
  },
};
