import { render, screen, within } from '@testing-library/react';
import { Footer } from './Footer';

describe('Footer', () => {
  it('renders a contentinfo landmark with sections, legal links and copyright', () => {
    render(
      <Footer
        sections={[{ label: 'Club', href: '/club', links: [{ label: 'Historia', href: '/club/historia' }] }]}
        legal={[{ label: 'Privacidad', href: '/legal/privacidad' }]}
        legalLabel="Legal"
        social={[{ label: 'Instagram', href: '#', external: true }]}
        socialLabel="Redes sociales"
        copyright="© 2026 Platzi FC"
      />,
    );
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Historia' })).toHaveAttribute('href', '/club/historia');
    expect(within(footer).getByRole('link', { name: 'Privacidad' })).toHaveAttribute('href', '/legal/privacidad');
    expect(within(footer).getByText('© 2026 Platzi FC')).toBeInTheDocument();
  });
});
