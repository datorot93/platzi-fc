import type { Meta, StoryObj } from '@storybook/react-vite';
import { sections } from '../../stories/fixtures';
import { MegaMenu } from '../MegaMenu';
import { MobileNav } from '../MobileNav';
import { SiteHeader } from './SiteHeader';

const meta = { title: 'Layout/SiteHeader', component: SiteHeader, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof SiteHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    logo: <a href="/" className="text-xl font-extrabold text-white">Platzi FC</a>,
    nav: <MegaMenu sections={sections} label="Navegación principal" />,
    mobileNav: <MobileNav sections={sections} label="Menú" openLabel="Abrir menú" closeLabel="Cerrar menú" />,
  },
};
