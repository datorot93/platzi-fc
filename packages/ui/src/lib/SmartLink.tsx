import type { ElementType, MouseEventHandler, ReactNode } from 'react';
import type { NavLink } from '@platzifc/types';

export interface SmartLinkProps {
  link: NavLink;
  linkComponent?: ElementType;
  className?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children?: ReactNode;
}

/** Enlace interno con el componente de la app (p. ej. Link de next-intl) o <a> si es externo. */
export function SmartLink({ link, linkComponent: LinkComponent = 'a', className, onClick, children }: SmartLinkProps) {
  const Tag = link.external ? 'a' : LinkComponent;
  return (
    <Tag href={link.href} className={className} onClick={onClick}>
      {children ?? link.label}
    </Tag>
  );
}
