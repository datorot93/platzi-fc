'use client';

import { useEffect, useId, useRef, useState, type ElementType, type FocusEvent, type KeyboardEvent } from 'react';
import clsx from 'clsx';
import type { NavSection } from '@platzifc/types';
import { SmartLink } from '../../lib/SmartLink';

export interface MegaMenuProps {
  sections: NavSection[];
  /** Nombre accesible del <nav>. */
  label: string;
  linkComponent?: ElementType;
}

/**
 * Navegación principal con paneles desplegables (patrón disclosure, no role="menu").
 * Un solo panel abierto; Escape, click fuera o perder el foco lo cierran.
 */
export function MegaMenu({ sections, label, linkComponent }: MegaMenuProps) {
  const [open, setOpen] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  useEffect(() => {
    if (open === null) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open !== null) {
      buttonRefs.current[open]?.focus();
      setOpen(null);
    }
  };

  const onBlur = (e: FocusEvent) => {
    if (!navRef.current?.contains(e.relatedTarget as Node | null)) setOpen(null);
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- delegación de Escape/foco del patrón disclosure; los controles son los <button>
    <nav ref={navRef} aria-label={label} onKeyDown={onKeyDown} onBlur={onBlur} className="relative">
      <ul className="flex items-center gap-1">
        {sections.map((section, i) => {
          const isOpen = open === i;
          const panelId = `${baseId}-panel-${i}`;
          return (
            <li key={section.href}>
              <button
                ref={(el) => {
                  buttonRefs.current[i] = el;
                }}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className={clsx(
                  'rounded-md px-3 py-2 font-semibold text-white hover:bg-brand-navy-700',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green',
                  isOpen && 'bg-brand-navy-700',
                )}
              >
                {section.label}
              </button>
              <div
                id={panelId}
                hidden={!isOpen}
                className="absolute left-0 top-full z-40 mt-2 w-full min-w-[20rem] rounded-lg border border-border bg-surface p-6 shadow-xl"
              >
                <ul className="grid grid-cols-2 gap-x-8 gap-y-2 md:grid-cols-3">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <SmartLink
                        link={link}
                        linkComponent={linkComponent}
                        onClick={() => setOpen(null)}
                        className="block rounded px-2 py-1 text-ink hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-brand-navy"
                      />
                    </li>
                  ))}
                </ul>
                <SmartLink
                  link={{ label: section.label, href: section.href }}
                  linkComponent={linkComponent}
                  onClick={() => setOpen(null)}
                  className="mt-4 inline-block font-semibold text-brand-navy underline underline-offset-4"
                />
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
