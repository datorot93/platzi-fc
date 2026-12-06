import type { NavSection } from '@platzifc/types';

/** Datos de ejemplo solo para Storybook. */
export const sections: NavSection[] = [
  {
    label: 'Equipos',
    href: '/equipos',
    links: [
      { label: 'Primer equipo', href: '/equipos/primer-equipo' },
      { label: 'Femenino', href: '/equipos/femenino' },
      { label: 'Filial', href: '/equipos/filial' },
      { label: 'Academia', href: '/equipos/academia' },
    ],
  },
  {
    label: 'Partidos',
    href: '/partidos',
    links: [
      { label: 'Calendario', href: '/partidos/calendario' },
      { label: 'Resultados', href: '/partidos/resultados' },
      { label: 'Clasificación', href: '/partidos/clasificacion' },
    ],
  },
  { label: 'Noticias', href: '/noticias', links: [{ label: 'Club', href: '/noticias/club' }] },
];
