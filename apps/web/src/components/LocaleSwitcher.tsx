'use client';

import { useLocale, useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@platzifc/ui/LanguageSwitcher';
import type { Locale } from '@platzifc/types';
import { getPathname, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

/** Cada idioma se nombra en su propio idioma. */
const languageNames: Record<Locale, string> = { es: 'Español', en: 'English' };

/** Selector de idioma que conserva la página actual. */
export function LocaleSwitcher() {
  const current = useLocale() as Locale;
  const pathname = usePathname();
  const t = useTranslations('chrome');

  return (
    <LanguageSwitcher
      current={current}
      label={t('language')}
      options={routing.locales.map((locale) => ({
        locale,
        label: languageNames[locale],
        href: getPathname({ href: pathname, locale }),
      }))}
    />
  );
}
