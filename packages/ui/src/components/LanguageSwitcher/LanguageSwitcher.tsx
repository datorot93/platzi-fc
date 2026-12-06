import clsx from 'clsx';
import type { Locale } from '@platzifc/types';

export interface LanguageOption {
  locale: Locale;
  /** Nombre del idioma en su propio idioma ("English"). */
  label: string;
  /** URL completa de la página actual en ese idioma. */
  href: string;
}

export interface LanguageSwitcherProps {
  current: Locale;
  options: LanguageOption[];
  /** Nombre accesible del grupo ("Idioma"). */
  label: string;
}

/** Enlaces a la misma página en cada idioma. Usa <a> normal: cambiar de idioma recarga la página. */
export function LanguageSwitcher({ current, options, label }: LanguageSwitcherProps) {
  return (
    <ul aria-label={label} className="flex items-center gap-1 text-sm">
      {options.map((o) => {
        const isCurrent = o.locale === current;
        return (
          <li key={o.locale}>
            <a
              href={o.href}
              hrefLang={o.locale}
              lang={o.locale}
              aria-current={isCurrent ? 'true' : undefined}
              className={clsx('rounded px-2 py-1 hover:underline', isCurrent && 'font-bold underline underline-offset-4')}
            >
              {o.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
