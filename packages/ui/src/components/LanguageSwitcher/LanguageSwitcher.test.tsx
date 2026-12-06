import { render, screen } from '@testing-library/react';
import { LanguageSwitcher } from './LanguageSwitcher';

describe('LanguageSwitcher', () => {
  it('links to the same page in the other locale and marks the current one', () => {
    render(
      <LanguageSwitcher
        current="es"
        label="Idioma"
        options={[
          { locale: 'es', label: 'Español', href: '/es/partidos/calendario' },
          { locale: 'en', label: 'English', href: '/en/partidos/calendario' },
        ]}
      />,
    );
    const en = screen.getByRole('link', { name: 'English' });
    expect(en).toHaveAttribute('href', '/en/partidos/calendario');
    expect(en).toHaveAttribute('hreflang', 'en');
    expect(en).toHaveAttribute('lang', 'en');
    expect(en).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Español' })).toHaveAttribute('aria-current', 'true');
  });
});
