import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoA11yViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test.describe('routing e i18n', () => {
  test('/ redirige a /es con la home en español', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/es$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Platzi FC' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('una ruta sin idioma redirige al idioma por defecto', async ({ page }) => {
    const res = await page.goto('/equipos');
    expect(res?.status()).toBe(200);
    await expect(page).toHaveURL(/\/es\/equipos$/);
  });

  test('un idioma no soportado da 404', async ({ page }) => {
    const res = await page.goto('/fr/equipos');
    expect(res?.status()).toBe(404);
  });

  test('una ruta fuera del sitemap da 404 con la página localizada', async ({ page }) => {
    const res = await page.goto('/es/equipos/no-existe');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('un segmento desconocido bajo /partidos da 404', async ({ page }) => {
    const res = await page.goto('/es/partidos/no-existe');
    expect(res?.status()).toBe(404);
  });

  test('un slug con tildes o ñ se muestra decodificado', async ({ page }) => {
    // Jugador del BFF falso (e2e/mock-bff/data/player-peña-andú.json).
    await page.goto('/es/equipos/primer-equipo/plantilla/pe%C3%B1a-and%C3%BA');
    await expect(page.getByRole('heading', { level: 1, name: 'Peña Andú' })).toBeVisible();
  });

  test('una ruta dinámica del sitemap muestra la página vacía con migas de pan', async ({ page }) => {
    // La ficha de jugador ya tiene datos; el cuerpo técnico sigue como página vacía.
    const res = await page.goto('/es/equipos/primer-equipo/cuerpo-tecnico/luka-perez');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Luka Perez' })).toBeVisible();
    const crumbs = page.getByRole('navigation', { name: 'Migas de pan' }).getByRole('listitem');
    await expect(crumbs).toHaveText(['Inicio›', 'Equipos›', 'Primer equipo›', 'Cuerpo técnico›', 'Luka Perez']);
    await expect(page).toHaveTitle('Luka Perez | Platzi FC');
  });

  test('el selector de idioma conserva la página actual', async ({ page }) => {
    await page.goto('/es/partidos/calendario');
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en\/partidos\/calendario$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1, name: 'Fixtures' })).toBeVisible();
  });
});

test.describe('navegación', () => {
  test('el enlace de salto es lo primero enfocable y lleva al contenido', async ({ page }) => {
    await page.goto('/es');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(skip).toBeFocused();
    await expect(skip).toHaveAttribute('href', '#contenido');
  });

  test('mega-menú con teclado (escritorio)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'solo escritorio');
    await page.goto('/es');
    const button = page.getByRole('button', { name: 'Equipos' });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Primer equipo' }).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();
  });

  test('menú móvil abre la navegación y lleva al calendario', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'solo móvil');
    await page.goto('/es');
    const button = page.getByRole('button', { name: 'Abrir menú' });
    await button.click();
    await expect(page.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('banner').getByRole('link', { name: 'Calendario' }).click();
    await expect(page).toHaveURL(/\/es\/partidos\/calendario$/);
  });
});

test.describe('accesibilidad (axe, WCAG 2.2 AA)', () => {
  test('sin scroll horizontal a 320 px (WCAG 1.4.10 Reflow)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ['/es', '/en/partidos/calendario']) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });

  for (const path of ['/es', '/en/partidos/calendario', '/es/club/historia']) {
    test(`sin violaciones en ${path}`, async ({ page }) => {
      await page.goto(path);
      await expectNoA11yViolations(page);
    });
  }

  test('sin violaciones con la navegación abierta', async ({ page, isMobile }) => {
    await page.goto('/es');
    if (isMobile) await page.getByRole('button', { name: 'Abrir menú' }).click();
    else await page.getByRole('button', { name: 'Equipos' }).click();
    await expectNoA11yViolations(page);
  });
});
