import type { ElementType, ReactNode } from 'react';
import clsx from 'clsx';

export interface ContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/** Ancho máximo de página y márgenes laterales comunes. */
export function Container({ as: Tag = 'div', className, children }: ContainerProps) {
  return <Tag className={clsx('mx-auto w-full max-w-7xl px-4', className)}>{children}</Tag>;
}
