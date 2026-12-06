import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** Clases de botón reutilizables también para enlaces con aspecto de botón (CTA). */
export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return clsx(
    'inline-flex items-center justify-center rounded-md font-semibold transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy',
    'disabled:cursor-not-allowed disabled:opacity-50',
    size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-base',
    variant === 'primary' && 'bg-brand-green text-brand-navy hover:bg-brand-green/85',
    variant === 'secondary' && 'bg-brand-navy text-white hover:bg-brand-navy-700',
    variant === 'ghost' && 'bg-transparent text-ink hover:bg-surface-alt',
  );
}

export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...rest }: ButtonProps) {
  return <button type={type} className={clsx(buttonClasses(variant, size), className)} {...rest} />;
}
