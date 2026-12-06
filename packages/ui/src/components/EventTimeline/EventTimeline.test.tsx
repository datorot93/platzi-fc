import { render, screen } from '@testing-library/react';
import { eventTypeLabels, events } from '../../fixtures';
import { EventTimeline } from './EventTimeline';

describe('EventTimeline', () => {
  it('lista los eventos en orden con el minuto de añadido', () => {
    render(<EventTimeline events={events} typeLabels={eventTypeLabels} homeName="Platzi FC" awayName="Unión Ribera" />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("12'");
    expect(items[1]).toHaveTextContent("45+2'");
    expect(items[1]).toHaveTextContent('Unión Ribera');
    expect(items[2]).toHaveTextContent('Cambio');
  });
});
