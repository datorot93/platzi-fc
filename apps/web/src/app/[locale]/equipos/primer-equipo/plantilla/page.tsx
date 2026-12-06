import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Heading } from '@platzifc/ui/Heading';
import { PlayerCard } from '@platzifc/ui/PlayerCard';
import type { Locale, PlayerPosition, SquadResponse } from '@platzifc/types';
import { PageShell, Unavailable } from '@/components/PageShell';
import { Link } from '@/i18n/navigation';
import { bffGet } from '@/lib/bff';
import { getCrumbs } from '@/lib/crumbs';
import { formatDate } from '@/lib/format';

export const revalidate = 60;
const SEGMENTS = ['equipos', 'primer-equipo', 'plantilla'];
const POSITIONS: PlayerPosition[] = ['goalkeeper', 'defender', 'midfielder', 'forward'];

interface Props {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getCrumbs(locale, SEGMENTS)).at(-1)?.label };
}

export default async function SquadPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [crumbs, t, squad] = await Promise.all([
    getCrumbs(locale, SEGMENTS),
    getTranslations('data'),
    bffGet<SquadResponse>('/v1/teams/own/squad', { tags: ['squad'], revalidate: 3600 }),
  ]);

  return (
    <PageShell crumbs={crumbs} title={crumbs.at(-1)?.label ?? ''}>
      {!squad.ok ? (
        <Unavailable />
      ) : (
        <div className="space-y-10">
          {POSITIONS.map((pos) => {
            const players = squad.data.players.filter((p) => p.position === pos);
            if (players.length === 0) return null;
            return (
              <section key={pos}>
                <Heading level={2} className="mb-4 text-2xl">{t(`positions.${pos}`)}</Heading>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {players.map((p) => (
                    <li key={p.slug}>
                      <PlayerCard
                        player={p}
                        href={`/equipos/primer-equipo/plantilla/${p.slug}`}
                        positionLabel={t(`position.${pos}`)}
                        linkComponent={Link}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {squad.data.staff.length > 0 && (
            <section>
              <Heading level={2} className="mb-4 text-2xl">{t('squad.staff')}</Heading>
              <ul className="grid gap-2 sm:grid-cols-2">
                {squad.data.staff.map((s) => (
                  <li key={s.fullName} className="rounded-lg border border-border p-3">
                    <span className="block font-semibold">{s.fullName}</span>
                    <span className="text-sm text-muted">{t.has(`squad.roles.${s.role}`) ? t(`squad.roles.${s.role}`) : s.role}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {squad.data.injured.length > 0 && (
            <section>
              <Heading level={2} className="mb-4 text-2xl">{t('squad.injured')}</Heading>
              <ul className="space-y-2">
                {squad.data.injured.map((i) => (
                  <li key={i.player.slug} className="rounded-lg border border-border p-3">
                    <span className="block font-semibold">{i.player.name}</span>
                    <span className="text-sm text-muted">
                      {i.description}
                      {i.expectedReturnOn && ` · ${t('squad.expectedReturn', { date: formatDate(i.expectedReturnOn, locale) })}`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </PageShell>
  );
}
