import type { Meta, StoryObj } from '@storybook/react-vite';
import { VisuallyHidden } from './VisuallyHidden';

const meta = { title: 'Base/VisuallyHidden', component: VisuallyHidden } satisfies Meta<typeof VisuallyHidden>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Solo para lectores de pantalla' },
  render: (args) => (
    <p>
      Texto visible. <VisuallyHidden {...args} />
    </p>
  ),
};
