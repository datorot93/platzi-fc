import { render, screen } from '@testing-library/react';
import { SkipLink } from './SkipLink';

describe('SkipLink', () => {
  it('links to #contenido and is only visible on focus', () => {
    render(<SkipLink>Saltar al contenido</SkipLink>);
    const link = screen.getByRole('link', { name: 'Saltar al contenido' });
    expect(link).toHaveAttribute('href', '#contenido');
    expect(link).toHaveClass('sr-only', 'focus:not-sr-only');
  });
});
