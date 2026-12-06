import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Heading } from '@platzifc/ui/Heading';
import type { Locale, PlayerDetail } from '@platzifc/types';
import { PageShell, Unavailable } from '@/components/PageShell';
import { bffGet } from '@/lib/bff';
import { getCrumbs } from '@/lib/crumbs';
import { formatDate } from '@/lib/format';

export const revalidate = 60;

interface Props {
  params: Promise<{ locale: Locale; slug: string }>;
}

const getPlayer = (slug: string) =>
  bffGet<PlayerDetail>(`/v1/players/${encodeURIComponent(decodeURIComponent(slug))}`, { tags: ['players'], revalidate: 3600 });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const player = await getPlayer(slug);
  return player.ok ? { title: player.data.name } : {};
}

export default async function PlayerPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [player, t] = await Promise.all([getPlayer(slug), getTranslations('data')]);
  if (!player.ok && player.reason === 'not_found') notFound();
  const segments = ['equipos', 'primer-equipo', 'plantilla', slug];
  const crumbs = await getCrumbs(locale, segments, player.ok ? player.data.name : undefined);

  if (!player.ok) {
    return (
      <PageShell crumbs={crumbs} title={crumbs.at(-1)?.label ?? ''}>
        <Unavailable />
      </PageShell>
    );
  }

  const p = player.data;
  const profile: [string, string | null][] = [
    [t('player.shirt'), p.shirtNumber?.toString() ?? null],
    [t('player.birthDate'), p.birthDate ? formatDate(p.birthDate, locale) : null],
    [t('player.nationality'), p.nationalityCode ? new Intl.DisplayNames([locale], { type: 'region' }).of(p.nationalityCode) ?? p.nationalityCode : null],
    [t('player.height'), p.heightCm ? `${p.heightCm} cm` : null],
    [t('player.weight'), p.weightKg ? `${p.weightKg} kg` : null],
    [t('player.foot'), p.preferredFoot ? t(`player.feet.${p.preferredFoot}`) : null],
  ];
  const numbers: [string, number][] = [
    [t('player.appearances'), p.season.appearances],
    [t('player.starts'), p.season.starts],
    [t('player.goals'), p.season.goals],
    [t('player.yellowCards'), p.season.yellowCards],
    [t('player.redCards'), p.season.redCards],
  ];

  return (
    <PageShell crumbs={crumbs} title={p.name}>
      {p.position && <p className="-mt-6 mb-8 text-lg text-muted">{t(`position.${p.position}`)}</p>}
      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <Heading level={2} className="mb-4 text-2xl">{t('player.profile')}</Heading>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            {profile.filter(([, v]) => v !== null).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <Heading level={2} className="mb-4 text-2xl">{t('player.season')}</Heading>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {numbers.map(([k, v]) => (
              <div key={k} className="rounded-lg border border-border p-3 text-center">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="text-2xl font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </PageShell>
  );
}
