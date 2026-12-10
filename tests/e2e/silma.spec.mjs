// Suite E2E Playwright — SILMA (sección 11 del Prompt Maestro)
import { test, expect } from '@playwright/test';

test.describe('SILMA E2E — flujos principales', () => {
  test('S01 carga 5 KPIs, 11 provincias, sin errores de consola ni CSP', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const src = msg.location()?.url ?? '';
      const external = /tile\.openstreetmap\.org|fonts\.(googleapis|gstatic)\.com/.test(src);
      if (!external) errors.push(`${msg.text()} ${src}`);
    });
    await page.route(/tile\.openstreetmap\.org|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());

    await page.goto('/');
    await expect(page.locator('#kpi-grid .kpi-card')).toHaveCount(5);
    await expect(page.locator('#ranking-list li')).toHaveCount(11);
    await expect(page.locator('#referential-banner')).toContainText('Información referencial');
    expect(errors).toEqual([]);
  });

  test('Alternancia de tema claro/oscuro', async ({ page }) => {
    await page.goto('/');
    const before = await page.locator('html').getAttribute('data-theme');
    await page.click('#btn-theme-toggle');
    const after = await page.locator('html').getAttribute('data-theme');
    expect(after).not.toBe(before);
  });

  test('S02 mapa permite filtrar y cambiar a alternativa tabular de 11 filas', async ({ page }) => {
    await page.goto('/mapa.html');
    await page.click('#toggle-map-table');
    await expect(page.locator('#map-table-wrap tbody tr')).toHaveCount(11);
  });

  test('S03 catálogo y S04 detalle individual tienen un único h1', async ({ page }) => {
    await page.goto('/provincias.html');
    await expect(page.locator('#provinces-grid .province-card')).toHaveCount(11);
    await page.goto('/provincias.html?id=huamanga');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Huamanga');
  });

  test('S05 vigilancia, S06 reportes, S07 transparencia, S08 acerca y S09 404', async ({ page }) => {
    for (const path of ['/alertas.html', '/reportes.html', '/transparencia.html', '/acerca.html']) {
      const res = await page.goto(path);
      expect(res.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
    }
    const nf = await page.goto('/ruta-inexistente');
    expect(nf.status()).toBe(404);
    await expect(page.locator('h1')).toContainText('404');
  });
});
