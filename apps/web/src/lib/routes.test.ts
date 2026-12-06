import { decodeSegments, humanizeSlug, resolveRoute } from './routes';

describe('resolveRoute', () => {
  it('resolves a static path with breadcrumbs from home', () => {
    const r = resolveRoute(['partidos', 'calendario']);
    expect(r?.node.segment).toBe('calendario');
    expect(r?.crumbs.map((c) => c.href)).toEqual(['/', '/partidos', '/partidos/calendario']);
    expect(r?.crumbs[0]?.labelKey).toBe('home');
  });

  it('resolves dynamic segments with humanized labels and null labelKey', () => {
    const r = resolveRoute(['partidos', '2027-28', 'pfc-vs-rival-2027-09-12', 'en-vivo']);
    expect(r?.crumbs).toHaveLength(5);
    expect(r?.crumbs[2]).toMatchObject({ labelKey: null, label: '2027/28', href: '/partidos/2027-28' });
    expect(r?.crumbs[3]).toMatchObject({ labelKey: null, label: 'Pfc Vs Rival 2027 09 12' });
    expect(r?.crumbs[4]).toMatchObject({ labelKey: 'enVivo', label: null });
  });

  it('prefers a static child over a dynamic sibling', () => {
    expect(resolveRoute(['partidos', 'resultados'])?.node.labelKey).toBe('resultados');
  });

  it('reuses the team subtree for the women team', () => {
    const r = resolveRoute(['equipos', 'femenino', 'plantilla', 'ana-ruiz']);
    expect(r?.crumbs.at(-1)).toMatchObject({ label: 'Ana Ruiz', href: '/equipos/femenino/plantilla/ana-ruiz' });
  });

  it('returns null for an unknown path', () => {
    expect(resolveRoute(['equipos', 'no-existe'])).toBeNull();
  });

  it('returns null for an external node', () => {
    expect(resolveRoute(['tienda'])).toBeNull();
  });

  it('returns null for the empty path', () => {
    expect(resolveRoute([])).toBeNull();
  });

  it('returns null for an unknown segment under partidos (season param only matches YYYY-YY)', () => {
    expect(resolveRoute(['partidos', 'no-existe'])).toBeNull();
    expect(resolveRoute(['partidos', 'xyz', 'abc', 'previa'])).toBeNull();
  });

  it('returns null when segments go deeper than the tree', () => {
    expect(resolveRoute(['club', 'historia', 'extra'])).toBeNull();
  });
});

describe('humanizeSlug', () => {
  it('turns a kebab-case slug into capitalized words', () => {
    expect(humanizeSlug('luka-perez')).toBe('Luka Perez');
  });

  it('formats a season slug as YYYY/YY', () => {
    expect(humanizeSlug('2027-28')).toBe('2027/28');
  });
});

describe('decodeSegments', () => {
  it('decodes percent-encoded segments so labels show real characters', () => {
    expect(decodeSegments(['pe%C3%B1as', 'and%C3%BA'])).toEqual(['peñas', 'andú']);
  });

  it('keeps a malformed segment as-is instead of throwing', () => {
    expect(decodeSegments(['%E0%A4%A'])).toEqual(['%E0%A4%A']);
  });
});
