import { render, screen } from '@testing-library/react';
import { PagePlaceholder } from './PagePlaceholder';

describe('PagePlaceholder', () => {
  it('renders the title as the page h1 and the description', () => {
    render(<PagePlaceholder title="Calendario" description="En construcción." />);
    expect(screen.getByRole('heading', { level: 1, name: 'Calendario' })).toBeInTheDocument();
    expect(screen.getByText('En construcción.')).toBeInTheDocument();
  });
});
