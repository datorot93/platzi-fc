import { render, screen } from '@testing-library/react';
import { Breadcrumbs } from './Breadcrumbs';

const items = [
  { label: 'Inicio', href: '/' },
  { label: 'Partidos', href: '/partidos' },
  { label: 'Calendario', href: '/partidos/calendario' },
];

describe('Breadcrumbs', () => {
  it('links every item but the last, which is marked as the current page', () => {
    render(<Breadcrumbs items={items} label="Migas de pan" />);
    const nav = screen.getByRole('navigation', { name: 'Migas de pan' });
    expect(nav.querySelectorAll('a')).toHaveLength(2);
    expect(screen.getByText('Calendario')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Partidos' })).toHaveAttribute('href', '/partidos');
  });

  it('uses the given link component', () => {
    const Custom = ({ href, children }: { href: string; children: React.ReactNode }) => (
      <a href={`/es${href}`}>{children}</a>
    );
    render(<Breadcrumbs items={items} label="Migas de pan" linkComponent={Custom} />);
    expect(screen.getByRole('link', { name: 'Partidos' })).toHaveAttribute('href', '/es/partidos');
  });
});
