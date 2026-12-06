import type { ReactNode } from 'react';

export interface SkipLinkProps {
  href?: string;
  children: ReactNode;
}

/** Primer enlace enfocable de la página: salta la navegación hasta el contenido principal. */
export function SkipLink({ href = '#contenido', children }: SkipLinkProps) {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-green focus:px-4 focus:py-2 focus:font-semibold focus:text-brand-navy"
    >
      {children}
    </a>
  );
}
