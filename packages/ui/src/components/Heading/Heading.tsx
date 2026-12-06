import type { ReactNode } from 'react';
import clsx from 'clsx';

export interface HeadingProps {
  level: 1 | 2 | 3 | 4;
  className?: string;
  children: ReactNode;
}

const sizes: Record<HeadingProps['level'], string> = {
  1: 'text-4xl md:text-display',
  2: 'text-3xl',
  3: 'text-2xl',
  4: 'text-xl',
};

export function Heading({ level, className, children }: HeadingProps) {
  const Tag = `h${level}` as const;
  return <Tag className={clsx('font-bold tracking-tight text-ink', sizes[level], className)}>{children}</Tag>;
}
