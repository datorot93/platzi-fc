import { render, screen } from '@testing-library/react';
import { TopBar } from './TopBar';

describe('TopBar', () => {
  it('renders the account, external shop and tickets CTA links', () => {
    render(
      <TopBar
        label="Accesos rápidos"
        languageSwitcher={<span>idioma</span>}
        accountLink={{ label: 'Mi cuenta', href: '/socios-aficionados/mi-cuenta' }}
        shopLink={{ label: 'Tienda', href: 'https://tienda.platzifc.com', external: true }}
        ticketsLink={{ label: 'Entradas', href: '/entradas' }}
      />,
    );
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveAttribute('href', '/socios-aficionados/mi-cuenta');
    expect(screen.getByRole('link', { name: 'Tienda' })).toHaveAttribute('href', 'https://tienda.platzifc.com');
    expect(screen.getByRole('link', { name: 'Entradas' })).toHaveAttribute('href', '/entradas');
  });
});
