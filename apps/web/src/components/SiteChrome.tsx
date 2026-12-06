import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Footer } from '@platzifc/ui/Footer';
import { MegaMenu } from '@platzifc/ui/MegaMenu';
import { MobileNav } from '@platzifc/ui/MobileNav';
import { SiteHeader } from '@platzifc/ui/SiteHeader';
import { SkipLink } from '@platzifc/ui/SkipLink';
import { TopBar } from '@platzifc/ui/TopBar';
import { headerSections, sitemap } from '@/config/sitemap';
import { Link } from '@/i18n/navigation';
import { navSections, topLevelLink } from '@/lib/navigation';
import { ClientLink } from './ClientLink';
import { LocaleSwitcher } from './LocaleSwitcher';

/** Secciones del footer: todo el primer nivel salvo legal (va en el pie) y la tienda externa (va en la barra superior). */
const footerSections = sitemap.map((n) => n.segment).filter((s) => s !== 'legal' && s !== 'tienda');

/** Placeholders hasta tener las cuentas oficiales. */
const socialNetworks = ['Instagram', 'X', 'YouTube', 'TikTok'];

/** Layout global: enlace de salto, barra superior, header con mega-menú, contenido y footer. */
export async function SiteChrome({ children }: { children: ReactNode }) {
  const [tNav, t] = await Promise.all([getTranslations('nav'), getTranslations('chrome')]);
  const nav = (key: string) => tNav(key);
  const header = navSections(headerSections, nav);
  const legal = navSections(['legal'], nav)[0]?.links ?? [];

  return (
    <>
      <SkipLink>{t('skipLink')}</SkipLink>
      <TopBar
        label={t('quickLinks')}
        languageSwitcher={<LocaleSwitcher />}
        accountLink={{ label: nav('miCuenta'), href: '/socios-aficionados/mi-cuenta' }}
        shopLink={topLevelLink('tienda', nav)}
        ticketsLink={topLevelLink('entradas', nav)}
        linkComponent={Link}
      />
      <SiteHeader
        logo={
          <Link href="/" className="text-xl font-extrabold tracking-tight text-white">
            Platzi <span className="text-brand-green">FC</span>
          </Link>
        }
        nav={<MegaMenu sections={header} label={t('mainNav')} linkComponent={ClientLink} />}
        mobileNav={
          <MobileNav
            sections={navSections(footerSections, nav)}
            label={t('mainNav')}
            openLabel={t('openMenu')}
            closeLabel={t('closeMenu')}
            linkComponent={ClientLink}
          />
        }
      />
      <main id="contenido" tabIndex={-1} className="focus:outline-none">
        {children}
      </main>
      <Footer
        sections={navSections(footerSections, nav)}
        legal={legal}
        legalLabel={nav('legal')}
        social={socialNetworks.map((label) => ({ label, href: '#', external: true }))}
        socialLabel={t('social')}
        copyright={t('copyright', { year: new Date().getFullYear() })}
        linkComponent={Link}
      />
    </>
  );
}
