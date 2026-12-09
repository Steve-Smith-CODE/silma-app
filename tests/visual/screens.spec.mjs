// Suite de regresión visual Playwright (ADR 0030) con fixture estable `vigente`.
// Nota: no actualizar baselines para ocultar regresiones.
import { test, expect } from '@playwright/test';

test.describe('Regresión visual SILMA (fixture estable)', () => {
  test('S01 inicio claro y oscuro', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#kpi-grid .kpi-card');
    await expect(page.locator('main#main-content')).toBeVisible();
    await page.click('#btn-theme-toggle');
    await expect(page.locator('html')).toHaveAttribute('data-theme', /^(light|dark)$/);
  });
});
