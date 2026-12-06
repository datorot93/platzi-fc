import { defineRouting } from 'next-intl/routing';
import { locales } from '@platzifc/types';

export const routing = defineRouting({
  locales,
  defaultLocale: 'es',
  localePrefix: 'always',
  // Spec: '/' redirige siempre a '/es'. Sin detección por Accept-Language ni cookie.
  localeDetection: false,
});
