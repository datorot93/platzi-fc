import type { ElementType } from 'react';
import type { NavLink } from '@platzifc/types';

export interface BreadcrumbsProps {
  items: NavLink[];
  /** Nombre accesible del <nav>, p. ej. "Migas de pan". */
  label: string;
  /** Componente de enlace (p. ej. el Link de next-intl). Por defecto <a>. */
  linkComponent?: ElementType;
}

export function Breadcrumbs({ items, label, linkComponent: LinkComponent = 'a' }: BreadcrumbsProps) {
  return (
    <nav aria-label={label} className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={item.href} className="flex items-center gap-2">
              {isLast ? (
                <span aria-current="page" className="font-medium text-ink">
                  {item.label}
                </span>
              ) : (
                <>
                  <LinkComponent href={item.href} className="underline-offset-4 hover:underline">
                    {item.label}
                  </LinkComponent>
                  <span aria-hidden="true">›</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
