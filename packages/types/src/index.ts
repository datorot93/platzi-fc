/** Idiomas soportados por la web. El primero es el idioma por defecto. */
export const locales = ['es', 'en'] as const;
export type Locale = (typeof locales)[number];

/** Enlace de navegación ya traducido, listo para pintar. */
export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

/** Sección de navegación (header, mega-menú, footer) con sus enlaces hijos. */
export interface NavSection {
  label: string;
  href: string;
  links: NavLink[];
}

/** Solo tipos: no genera ninguna importación en tiempo de ejecución. */
export type * from './sports.js';
