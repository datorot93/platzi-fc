import type { ReactNode } from 'react';

/** Texto solo para lectores de pantalla. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
