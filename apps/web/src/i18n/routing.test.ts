import { routing } from './routing';

describe('routing', () => {
  it('supports es and en with es as default and always prefixes the locale', () => {
    expect(routing.locales).toEqual(['es', 'en']);
    expect(routing.defaultLocale).toBe('es');
    expect(routing.localePrefix).toBe('always');
  });

  it('does not detect the locale from the browser: / always goes to /es (spec)', () => {
    expect(routing.localeDetection).toBe(false);
  });
});
