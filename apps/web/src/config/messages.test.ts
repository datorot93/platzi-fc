import es from '../../messages/es.json';
import en from '../../messages/en.json';
import { allLabelKeys } from '@/lib/routes';

function flatten(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v !== null && typeof v === 'object' ? flatten(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('messages', () => {
  it('es and en define exactly the same keys', () => {
    expect(flatten(en).sort()).toEqual(flatten(es).sort());
  });

  it('every sitemap labelKey exists under nav in both locales', () => {
    const keys = new Set(flatten(es));
    const missing = allLabelKeys().filter((k) => !keys.has(`nav.${k}`));
    expect(missing).toEqual([]);
    expect(allLabelKeys().length).toBeGreaterThan(50);
  });
});
