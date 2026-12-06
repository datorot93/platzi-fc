import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@platzifc/types';
import { MatchListPage } from '@/components/MatchListPage';
import { getCrumbs } from '@/lib/crumbs';

export const revalidate = 60;

interface Props {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getCrumbs(locale, ['partidos', 'calendario'])).at(-1)?.label };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MatchListPage locale={locale} status="scheduled" />;
}
