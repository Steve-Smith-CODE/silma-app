// Medición de laboratorio de Core Web Vitals (LCP, CLS, INP aproximado) con Playwright + CDP.
// Uso: node tools/perf-lab.mjs [baseUrl] > informe.json
// Condiciones: servidor local con fixture `vigente`; perfiles "escritorio" (sin limitación) y
// "móvil" (390 px, CPU 4×, red 1.6 Mbps / 150 ms RTT). Tiles de OSM bloqueados (no medibles aquí).
// INP: latencia de la interacción más lenta observada (Event Timing, durationThreshold 16 ms)
// al pulsar el botón de tema y el de actualizar; es una aproximación de laboratorio, no dato de campo.
import { chromium } from '@playwright/test';

const BASE = process.argv[2] || 'http://127.0.0.1:8799';
const PAGES = ['/', '/mapa.html', '/provincias.html', '/provincias.html?id=huamanga', '/alertas.html', '/reportes.html', '/transparencia.html', '/acerca.html'];
const PROFILES = [
  { name: 'escritorio', viewport: { width: 1440, height: 900 }, cpu: 1, net: null },
  { name: 'movil', viewport: { width: 390, height: 844 }, cpu: 4, net: { latency: 150, downloadThroughput: 200_000, uploadThroughput: 96_000 } },
];
const RUNS = 3;

const OBSERVER = () => {
  window.__cwv = { lcp: 0, cls: 0, inp: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__cwv.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cwv.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__cwv.inp = Math.max(window.__cwv.inp, e.duration); }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
};

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
const results = [];
for (const prof of PROFILES) {
  for (const url of PAGES) {
    const runs = [];
    for (let i = 0; i < RUNS; i += 1) {
      const ctx = await browser.newContext({ viewport: prof.viewport });
      const page = await ctx.newPage();
      await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: prof.cpu });
      if (prof.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...prof.net });
      await page.addInitScript(OBSERVER);
      const t0 = Date.now();
      await page.goto(BASE + url, { waitUntil: 'networkidle' });
      const load = Date.now() - t0;
      for (const sel of ['#btn-theme-toggle', '#btn-theme-toggle', '#btn-refresh']) {
        const el = page.locator(sel);
        if (await el.count()) { await el.first().click(); await page.waitForTimeout(250); }
      }
      await page.waitForTimeout(400);
      const cwv = await page.evaluate(() => window.__cwv);
      const bytes = await page.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0)
        + (performance.getEntriesByType('navigation')[0]?.transferSize || 0));
      runs.push({ ...cwv, load, bytes });
      await ctx.close();
    }
    results.push({
      profile: prof.name, url,
      lcp_ms: Math.round(median(runs.map((r) => r.lcp))),
      cls: Number(median(runs.map((r) => r.cls)).toFixed(3)),
      inp_ms: Math.round(median(runs.map((r) => r.inp))),
      networkidle_ms: Math.round(median(runs.map((r) => r.load))),
      transfer_kb: Math.round(median(runs.map((r) => r.bytes)) / 1024),
    });
  }
}
await browser.close();
console.log(JSON.stringify({ date: new Date().toISOString(), base: BASE, runs_per_page: RUNS, results }, null, 2));
