// Configuración Playwright para pruebas E2E, visuales y accesibilidad de silma-app (ADR 0030).
// Uso tras instalar Playwright en dev/CI: npx playwright test

export default {
  testDir: './tests',
  testMatch: ['**/e2e/*.spec.mjs', '**/accessibility/*.spec.mjs', '**/visual/*.spec.mjs'],
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://127.0.0.1:8799',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // En local puede usarse un Chrome del sistema: PW_CHROME=/ruta/al/chrome
    ...(process.env.PW_CHROME ? { launchOptions: { executablePath: process.env.PW_CHROME } } : {}),
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.02 } },
  snapshotPathTemplate: '{testDir}/visual/__screenshots__/{projectName}/{arg}{ext}',
  webServer: {
    command: 'node scripts/dev-server.mjs --port=8799 --fixture=vigente',
    url: 'http://127.0.0.1:8799/health',
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
  projects: [
    { name: 'desktop-1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'laptop-1280', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'tablet-768', use: { viewport: { width: 768, height: 1024 } } },
    { name: 'mobile-390', use: { viewport: { width: 390, height: 844 } } },
  ],
};
