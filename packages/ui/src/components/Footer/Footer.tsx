import type { ElementType } from 'react';
import type { NavLink, NavSection } from '@platzifc/types';
import { SmartLink } from '../../lib/SmartLink';
import { Container } from '../Container';

export interface FooterProps {
  sections: NavSection[];
  legal: NavLink[];
  legalLabel: string;
  social: NavLink[];
  socialLabel: string;
  copyright: string;
  linkComponent?: ElementType;
}

/** Footer global (home, bloque 15): sitemap resumido, redes sociales y legal. */
export function Footer({ sections, legal, legalLabel, social, socialLabel, copyright, linkComponent }: FooterProps) {
  return (
    <footer className="mt-16 bg-brand-navy text-white">
      <Container className="grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => (
          <div key={section.href}>
            <SmartLink link={{ label: section.label, href: section.href }} linkComponent={linkComponent} className="font-bold hover:underline" />
            {section.links.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm text-white/85">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <SmartLink link={link} linkComponent={linkComponent} className="hover:underline" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </Container>
      <div className="border-t border-white/20">
        <Container className="flex flex-col gap-4 py-6 text-sm md:flex-row md:items-center md:justify-between">
          <ul aria-label={socialLabel} className="flex gap-4">
            {social.map((link) => (
              <li key={link.label}>
                <SmartLink link={link} linkComponent={linkComponent} className="hover:underline" />
              </li>
            ))}
          </ul>
          <nav aria-label={legalLabel}>
            <ul className="flex flex-wrap gap-4">
              {legal.map((link) => (
                <li key={link.href}>
                  <SmartLink link={link} linkComponent={linkComponent} className="hover:underline" />
                </li>
              ))}
            </ul>
          </nav>
          <p>{copyright}</p>
        </Container>
      </div>
    </footer>
  );
}
