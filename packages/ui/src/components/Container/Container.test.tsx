import { render, screen } from '@testing-library/react';
import { Container } from './Container';

describe('Container', () => {
  it('renders as the given element with the page width classes', () => {
    render(<Container as="section">Contenido</Container>);
    const el = screen.getByText('Contenido');
    expect(el.tagName).toBe('SECTION');
    expect(el).toHaveClass('mx-auto', 'max-w-7xl', 'px-4');
  });
});
