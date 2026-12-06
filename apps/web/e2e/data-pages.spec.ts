import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import type { HomeSummary, MatchSummary, SquadResponse, StandingsResponse } from '@platzifc/types';

/** Páginas con datos contra el BFF falso (e2e/mock-bff). */
const DATA = join(dirname(fileURLToPath(import.meta.url)), 'mock-bff/data');
const data = <T>(file: string): T => JSON.parse(readFileSync(join(DATA, file), 'utf8')) as T;
const home = data<HomeSummary>('home.json');
const squad = data<SquadResponse>('squad.json');
const scheduled = data<MatchSummary[]>('matches-scheduled.json');
const finished = data<MatchSummary[]>('matches-finished.json');
const standings = data<StandingsResponse>(`standings-${home.standings!.competition.slug}.json`);
const forward = squad.players.find((p) => p.position === 'forward')!;
const played = finished[0]!;

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
async function expectNoA11yViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test.describe('home con datos', () => {
  test('muestra el match strip y la clasificación resumida', async ({ page }) => {
    await page.goto('/es');
    const strip = page.getByRole('region', { name: 'Partidos' });
    await expect(strip).toContainText('Próximo partido');
    await expect(strip).toContainText(home.nextMatch!.home.name);
    const table = page.getByRole('table', { name: 'Clasificación' });
    await expect(table.locator('tr[aria-current="true"]')).toContainText('Platzi FC');
    await expect(table.getByRole('row')).toHaveCount(6);
  });
});

test.describe('plantilla y ficha', () => {
  test('la plantilla agrupa por posición y enlaza a cada ficha', async ({ page }) => {
    await page.goto('/es/equipos/primer-equipo/plantilla');
    await expect(page.getByRole('heading', { level: 2, name: 'Porteros' })).toBeVisible();
    await expect(page.getByRole('link', { name: new RegExp(forward.name) })).toHaveAttribute('href', `/es/equipos/primer-equipo/plantilla/${forward.slug}`);
  });

  test('la ficha muestra el jugador y sus números de la temporada', async ({ page }) => {
    await page.goto(`/es/equipos/primer-equipo/plantilla/${forward.slug}`);
    await expect(page.getByRole('heading', { level: 1, name: forward.name })).toBeVisible();
    await expect(page.getByText('Goles', { exact: true })).toBeVisible();
    await expect(page).toHaveTitle(`${forward.name} | Platzi FC`);
  });

  test('un jugador inexistente da 404', async ({ page }) => {
    const res = await page.goto('/es/equipos/primer-equipo/plantilla/no-existe');
    expect(res?.status()).toBe(404);
  });
});

test.describe('partidos', () => {
  test('el calendario lista los partidos programados y enlaza al Match Center', async ({ page }) => {
    await page.goto('/es/partidos/calendario');
    await expect(page.getByRole('article')).toHaveCount(scheduled.length);
    await expect(page.getByRole('article').first().getByRole('link')).toHaveAttribute('href', `/es/partidos/${scheduled[0]!.seasonSlug}/${scheduled[0]!.slug}`);
  });

  test('los resultados muestran el marcador', async ({ page }) => {
    await page.goto('/es/partidos/resultados');
    await expect(page.getByRole('article').first()).toContainText(`${played.homeScore} – ${played.awayScore}`);
  });

  test('la clasificación completa tiene 20 equipos', async ({ page }) => {
    await page.goto(`/es/partidos/clasificacion/${standings.competition.slug}`);
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(standings.rows.length + 1);
  });

  test('Clasificación del menú lleva a la clasificación de la liga', async ({ page }) => {
    await page.goto('/es/partidos/clasificacion');
    await expect(page).toHaveURL(new RegExp(`/es/partidos/clasificacion/${standings.competition.slug}$`));
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(standings.rows.length + 1);
  });

  test('la jornada y la forma salen en el idioma de la página', async ({ page }) => {
    await page.goto('/en/partidos/resultados');
    await expect(page.getByRole('article').first()).toContainText(`Matchday ${played.round}`);
    await page.goto(`/es/partidos/clasificacion/${standings.competition.slug}`);
    const first = standings.rows[0]!;
    const short = first.form!.replace(/W/g, 'G').replace(/D/g, 'E').replace(/L/g, 'P');
    await expect(page.getByRole('row').nth(1)).toContainText(short);
    await expect(page.getByRole('row').nth(1)).toContainText('del más antiguo al más reciente');
  });

  test('el Match Center muestra marcador, eventos y alineaciones', async ({ page }) => {
    await page.goto(`/es/partidos/${played.seasonSlug}/${played.slug}`);
    await expect(page.getByRole('heading', { level: 1, name: `${played.home.name} – ${played.away.name}` })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Minuto a minuto' })).toBeVisible();
    await expect(page.getByRole('list', { name: 'Titulares' }).first()).toBeVisible();
  });

  test('segmentos que no son una temporada dan 404', async ({ page }) => {
    expect((await page.goto('/es/partidos/calendario/x'))?.status()).toBe(404);
    expect((await page.goto('/es/partidos/abc/def'))?.status()).toBe(404);
    expect((await page.goto('/es/partidos/2026-27/no-existe'))?.status()).toBe(404);
  });

  test('las subpestañas del Match Center siguen como página vacía', async ({ page }) => {
    const res = await page.goto(`/es/partidos/${played.seasonSlug}/${played.slug}/previa`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Previa' })).toBeVisible();
  });
});

test.describe('accesibilidad de las páginas con datos', () => {
  const paths = [
    '/es',
    '/en/equipos/primer-equipo/plantilla',
    `/es/equipos/primer-equipo/plantilla/${forward.slug}`,
    '/en/partidos/resultados',
    `/es/partidos/clasificacion/${standings.competition.slug}`,
    `/en/partidos/${played.seasonSlug}/${played.slug}`,
  ];

  for (const path of paths) {
    test(`sin violaciones y sin scroll horizontal a 320 px en ${path}`, async ({ page }) => {
      await page.goto(path);
      await expectNoA11yViolations(page);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }
});
