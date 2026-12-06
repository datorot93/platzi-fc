import { defineRouting } from 'next-intl/routing';
import { locales } from '@platzifc/types';

export const routing = defineRouting({
  locales,
  defaultLocale: 'es',
  localePrefix: 'always',
});
