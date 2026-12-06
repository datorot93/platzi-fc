import { render, screen } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders a button with type="button" by default', () => {
    render(<Button variant="primary">Comprar</Button>);
    expect(screen.getByRole('button', { name: 'Comprar' })).toHaveAttribute('type', 'button');
  });

  it('passes the disabled attribute through', () => {
    render(<Button disabled>Comprar</Button>);
    expect(screen.getByRole('button', { name: 'Comprar' })).toBeDisabled();
  });
});
