// Suite de accesibilidad WCAG 2.2 AA — SILMA (ADR 0029)
import { test, expect } from '@playwright/test';

const PAGES = ['/', '/mapa.html', '/provincias.html', '/provincias.html?id=huamanga', '/alertas.html', '/reportes.html', '/transparencia.html', '/acerca.html'];

test.describe('WCAG 2.2 AA — estructura, teclado y reflow', () => {
  for (const url of PAGES) {
    test(`sin overflow horizontal, skip-link y único h1 en ${url}`, async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('a.skip-link')).toHaveCount(1);
      await expect(page.locator('main#main-content')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      expect(overflow).toBe(false);
    });
  }

  test('navegación por teclado alcanza skip-link como primer foco', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.locator('a.skip-link')).toBeFocused();
  });
});
