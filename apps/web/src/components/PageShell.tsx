import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Breadcrumbs } from '@platzifc/ui/Breadcrumbs';
import { Container } from '@platzifc/ui/Container';
import { DataUnavailable } from '@platzifc/ui/DataUnavailable';
import { Heading } from '@platzifc/ui/Heading';
import type { NavLink } from '@platzifc/types';
import { Link } from '@/i18n/navigation';

/** Estructura común de las páginas con datos: migas de pan, h1 y contenido. */
export async function PageShell({ crumbs, title, children }: { crumbs: NavLink[]; title: string; children: ReactNode }) {
  const t = await getTranslations('breadcrumbs');
  return (
    <Container className="py-10">
      {crumbs.length > 0 && <Breadcrumbs items={crumbs} label={t('label')} linkComponent={Link} />}
      <Heading level={1} className="mt-6">
        {title}
      </Heading>
      <div className="mt-8">{children}</div>
    </Container>
  );
}

/** Modo degradado: el BFF no responde. */
export async function Unavailable() {
  const t = await getTranslations('data');
  return <DataUnavailable title={t('unavailableTitle')} description={t('unavailableDescription')} />;
}
