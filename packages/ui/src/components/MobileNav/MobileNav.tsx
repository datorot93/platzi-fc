'use client';

import { useEffect, useId, useRef, useState, type ElementType, type FocusEvent, type KeyboardEvent } from 'react';
import type { NavSection } from '@platzifc/types';
import { SmartLink } from '../../lib/SmartLink';

export interface MobileNavProps {
  sections: NavSection[];
  /** Nombre accesible del <nav> móvil. */
  label: string;
  openLabel: string;
  closeLabel: string;
  linkComponent?: ElementType;
}

/** Menú de navegación para pantallas pequeñas: un botón que despliega todas las secciones. */
export function MobileNav({ sections, label, openLabel, closeLabel, linkComponent }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open]);

  // El panel tapa el contenido: si el foco sale del menú, se cierra para no ocultarlo (WCAG 2.4.11).
  const onBlur = (e: FocusEvent) => {
    if (!navRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      setOpen(false);
      buttonRef.current?.focus();
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- delegación de Escape/foco del patrón disclosure; los controles son los <button>
    <nav ref={navRef} aria-label={label} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((v) => !v)}
        className="rounded-md p-2 text-white hover:bg-brand-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
      >
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <div id={panelId} hidden={!open} className="absolute inset-x-0 top-full z-40 max-h-[80vh] overflow-y-auto bg-surface p-4 shadow-xl">
        <ul className="space-y-4">
          {sections.map((section) => (
            <li key={section.href}>
              <SmartLink
                link={{ label: section.label, href: section.href }}
                linkComponent={linkComponent}
                onClick={() => setOpen(false)}
                className="block text-lg font-bold text-brand-navy"
              />
              {section.links.length > 0 && (
                <ul className="mt-2 grid grid-cols-2 gap-2 pl-2">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <SmartLink link={link} linkComponent={linkComponent} onClick={() => setOpen(false)} className="block py-1 text-ink" />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
