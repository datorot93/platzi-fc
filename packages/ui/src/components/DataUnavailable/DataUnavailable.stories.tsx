import type { Meta, StoryObj } from '@storybook/react-vite';
import { DataUnavailable } from './DataUnavailable';

const meta = { title: 'Datos/DataUnavailable', component: DataUnavailable } satisfies Meta<typeof DataUnavailable>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { title: 'Datos no disponibles', description: 'Vuelve a intentarlo en unos minutos.' } };
