// Auditoría automática axe-core (WCAG 2.0/2.1/2.2 A y AA) en todas las páginas — ADR 0029.
// axe se inyecta con page.evaluate (no se ve afectado por la CSP de la página).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['/', '/mapa.html', '/provincias.html', '/provincias.html?id=huamanga', '/alertas.html', '/reportes.html'];

test.beforeEach(async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

for (const url of PAGES) {
  for (const theme of ['light', 'dark']) {
    test(`axe WCAG AA sin violaciones graves: ${url} (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      // La pantalla de carga se desvanece (opacidad < 1): evaluar cuando ya no está.
      await page.locator('#silma-splash').waitFor({ state: 'detached', timeout: 10_000 }).catch(() => {});
      await page.evaluate(AXE);
      const res = await page.evaluate(() => window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        resultTypes: ['violations'],
      }));
      const serious = res.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
      const summary = serious.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodos — ${v.nodes[0]?.target}`);
      expect(summary, summary.join('\n')).toEqual([]);
    });
  }
}
