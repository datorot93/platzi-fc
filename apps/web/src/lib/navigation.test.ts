import { navSections, topLevelLink } from './navigation';

const t = (key: string) => `T:${key}`;

describe('navSections', () => {
  it('builds sections in the given order with their static direct children', () => {
    const [equipos, partidos] = navSections(['equipos', 'partidos'], t);
    expect(equipos).toEqual({
      label: 'T:equipos',
      href: '/equipos',
      links: [
        { label: 'T:primerEquipo', href: '/equipos/primer-equipo' },
        { label: 'T:femenino', href: '/equipos/femenino' },
        { label: 'T:filial', href: '/equipos/filial' },
        { label: 'T:academia', href: '/equipos/academia' },
      ],
    });
    // [temporada] es dinámico: no aparece en la navegación
    expect(partidos?.links.map((l) => l.href)).toEqual([
      '/partidos/calendario',
      '/partidos/resultados',
      '/partidos/clasificacion',
    ]);
  });

  it('throws for an unknown section so a typo never ships silently', () => {
    expect(() => navSections(['no-existe'], t)).toThrow(/no-existe/);
  });
});

describe('topLevelLink', () => {
  it('returns the external URL for the shop', () => {
    expect(topLevelLink('tienda', t)).toEqual({ label: 'T:tienda', href: 'https://tienda.platzifc.com', external: true });
  });
});
