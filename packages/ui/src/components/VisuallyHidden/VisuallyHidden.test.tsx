import { render, screen } from '@testing-library/react';
import { VisuallyHidden } from './VisuallyHidden';

describe('VisuallyHidden', () => {
  it('keeps the text in the document but visually hidden', () => {
    render(<VisuallyHidden>Abrir menú</VisuallyHidden>);
    expect(screen.getByText('Abrir menú')).toHaveClass('sr-only');
  });
});
