import type { ReactNode } from 'react';
import { Container } from '../Container';

export interface SiteHeaderProps {
  logo: ReactNode;
  /** Navegación de escritorio (visible desde lg). */
  nav: ReactNode;
  /** Navegación móvil (visible por debajo de lg). */
  mobileNav: ReactNode;
}

/** Header global (home, bloque 1). */
export function SiteHeader({ logo, nav, mobileNav }: SiteHeaderProps) {
  return (
    <header className="relative bg-brand-navy text-white">
      <Container className="flex h-16 items-center justify-between gap-6">
        {logo}
        <div className="hidden lg:block">{nav}</div>
        <div className="lg:hidden">{mobileNav}</div>
      </Container>
    </header>
  );
}
