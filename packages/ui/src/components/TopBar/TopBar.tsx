import type { ElementType, ReactNode } from 'react';
import type { NavLink } from '@platzifc/types';
import { SmartLink } from '../../lib/SmartLink';
import { buttonClasses } from '../Button';
import { Container } from '../Container';

export interface TopBarProps {
  /** Nombre accesible de la barra ("Accesos rápidos"). */
  label: string;
  languageSwitcher: ReactNode;
  accountLink: NavLink;
  shopLink: NavLink;
  ticketsLink: NavLink;
  linkComponent?: ElementType;
}

/** Barra superior (home, bloque 0): idioma, cuenta, tienda y CTA de entradas. */
export function TopBar({ label, languageSwitcher, accountLink, shopLink, ticketsLink, linkComponent }: TopBarProps) {
  return (
    <div className="bg-ink text-white">
      <Container className="flex items-center justify-between gap-4 py-1.5">
        {languageSwitcher}
        <nav aria-label={label}>
          <ul className="flex items-center gap-4 whitespace-nowrap text-sm">
            <li>
              <SmartLink link={accountLink} linkComponent={linkComponent} className="hover:underline" />
            </li>
            <li>
              <SmartLink link={shopLink} linkComponent={linkComponent} className="hover:underline" />
            </li>
            <li>
              <SmartLink link={ticketsLink} linkComponent={linkComponent} className={buttonClasses('primary', 'sm')} />
            </li>
          </ul>
        </nav>
      </Container>
    </div>
  );
}
