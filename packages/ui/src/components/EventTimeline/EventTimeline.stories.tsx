import type { Meta, StoryObj } from '@storybook/react-vite';
import { eventTypeLabels, events } from '../../fixtures';
import { EventTimeline } from './EventTimeline';

const meta = { title: 'Datos/EventTimeline', component: EventTimeline } satisfies Meta<typeof EventTimeline>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { events, typeLabels: eventTypeLabels, homeName: 'Platzi FC', awayName: 'Unión Ribera' } };
