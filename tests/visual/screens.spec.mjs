// Regresión visual Playwright (ADR 0030) con fixture estable `vigente` (datos sintéticos de silma-core).
// Las referencias se generan desde el diseño aprobado; NO actualizarlas para ocultar regresiones.
import { test, expect } from '@playwright/test';

const SCREENS = [
  ['s01-inicio', '/'],
  ['s02-mapa', '/mapa.html'],
  ['s03-provincias', '/provincias.html'],
  ['s04-detalle', '/provincias.html?id=huamanga'],
  ['s05-vigilancia', '/alertas.html'],
  ['s06-reportes', '/reportes.html'],
];

// Referencias solo para escritorio y móvil (los extremos); tablet/laptop se cubren con E2E y axe.
test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop-1440', 'mobile-390'].includes(info.project.name), 'referencias solo en 1440 y 390');
  // Recursos externos bloqueados para que la captura sea determinista.
  await page.route(/tile\.openstreetmap\.org|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

for (const [name, url] of SCREENS) {
  for (const theme of ['light', 'dark']) {
    test(`${name} ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      // La pantalla de carga se desvanece (opacidad < 1): evaluar cuando ya no está.
      await page.locator('#silma-splash').waitFor({ state: 'detached', timeout: 10_000 }).catch(() => {});
      await expect(page).toHaveScreenshot(`${name}-${theme}.png`, {
        fullPage: true,
        animations: 'disabled',
        maxDiffPixelRatio: 0.02,
        mask: [page.locator('[data-dynamic], time, .leaflet-tile-pane')],
      });
    });
  }
}
