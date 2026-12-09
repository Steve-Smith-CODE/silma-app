#!/usr/bin/env node
// Servidor local de desarrollo para silma-app (cero dependencias externas).
// Sirve public/ con cabeceras de seguridad + API local compatible con OpenAPI 3.1:
//   - Modo por defecto (--live): consulta agrupada única a Open-Meteo (caché 6 h) con motor determinista v0.1.
//   - Modo fixture (--fixture=vigente|caducado|sin_datos): devuelve fixtures deterministas de pruebas.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const FIXTURES_DIR = path.join(ROOT, 'tests', 'fixtures');
const PROVINCES_CFG = path.resolve(ROOT, '..', 'api', 'config', 'provinces.json');

const args = process.argv.slice(2);
const portArg = args.find((a) => a.startsWith('--port='));
const fixtureArg = args.find((a) => a.startsWith('--fixture='));
const PORT = Number(portArg?.split('=')[1] ?? process.env.PORT ?? 8788);
const FIXTURE_MODE = fixtureArg?.split('=')[1] ?? null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), camera=(), microphone=()',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
};

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const r = (d) => (d * Math.PI) / 180;
  const dp = r(lat2 - lat1);
  const dl = r(lon2 - lon1);
  const a = Math.sin(dp / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function classify(mm) {
  if (mm === null || mm === undefined || !Number.isFinite(mm)) return ['sin_datos', 'Sin datos'];
  if (mm >= 15.0) return ['umbral_alto', 'Umbral alto (referencial)'];
  if (mm >= 7.5) return ['vigilancia', 'Vigilancia (referencial)'];
  return ['normal', 'Normal'];
}

let cachedSnapshot = null;
let cachedAtMs = 0;

async function getSnapshot() {
  if (FIXTURE_MODE) {
    const provFile = path.join(FIXTURES_DIR, `${FIXTURE_MODE}__provincias.json`);
    const data = JSON.parse(fs.readFileSync(provFile, 'utf8'));
    return data;
  }

  const SIX_HOURS = 6 * 60 * 60 * 1000;
  if (cachedSnapshot && Date.now() - cachedAtMs < SIX_HOURS) {
    return cachedSnapshot;
  }

  const catalog = JSON.parse(fs.readFileSync(PROVINCES_CFG, 'utf8')).provinces;
  const lats = catalog.map((p) => p.lat.toFixed(4)).join(',');
  const lons = catalog.map((p) => p.lon.toFixed(4)).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&daily=precipitation_sum&timezone=America%2FLima&forecast_days=1`;

  try {
    const resp = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'SILMA-dev/0.1' } });
    if (!resp.ok) throw new Error(`Open-Meteo HTTP ${resp.status}`);
    const items = await resp.json();
    if (!Array.isArray(items) || items.length !== 11) throw new Error('Lote inválido');

    const nowIso = new Date().toISOString();
    const forecastDate = items[0].daily.time[0];
    const provinces = catalog.map((p, i) => {
      const it = items[i];
      const mm = it.daily.precipitation_sum[0];
      const [level, levelLabel] = classify(mm);
      const dist = Math.round(haversine(p.lat, p.lon, it.latitude, it.longitude) * 100) / 100;
      return {
        id: p.id,
        name: p.name,
        capital: p.capital,
        ubigeo: p.ubigeo,
        point: { lat: p.lat, lon: p.lon },
        grid: { lat: it.latitude, lon: it.longitude, distance_km: dist },
        precipitation_mm: mm,
        unit: 'mm',
        period: 'P1D',
        data_kind: 'forecast',
        level,
        level_computed: level,
        level_label: levelLabel,
        thresholds: { yellow_mm: 7.5, red_mm: 15.0 },
      };
    });

    cachedSnapshot = {
      metadata: {
        service: 'SILMA',
        service_version: '0.1.0-local-dev',
        api_version: 'v1',
        data_kind: 'forecast',
        freshness: 'vigente',
        served_at: nowIso,
        request_id: crypto.randomUUID().slice(0, 8),
        disclaimer:
          'Información referencial basada en pronóstico numérico. No es alerta temprana oficial ni sustituye a SENAMHI, INDECI o CENEPRED. Un punto no representa toda la provincia.',
        warning: null,
        snapshot: {
          id: `local-${Date.now()}`,
          schema_version: '1.0.0',
          generated_at: nowIso,
          forecast_date: forecastDate,
          age_minutes: 0,
          timezone: 'America/Lima',
          thresholds_version: '0.1.0-demo',
          thresholds_validated: false,
          source: {
            provider: 'Open-Meteo',
            url: 'https://open-meteo.com/',
            license: 'CC BY 4.0',
            attribution: 'Weather data by Open-Meteo.com',
            variable: 'precipitation_sum',
            unit: 'mm',
            period: 'P1D',
            model: 'best_match (selección automática del proveedor)',
          },
        },
      },
      provinces,
    };
    cachedAtMs = Date.now();
    return cachedSnapshot;
  } catch {
    return JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, 'vigente__provincias.json'), 'utf8'));
  }
}

function sendJson(req, res, status, payload) {
  const body = JSON.stringify(payload);
  const etag = `"${crypto.createHash('sha256').update(body).digest('hex').slice(0, 16)}"`;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ...SECURITY_HEADERS, ETag: etag });
    res.end();
    return;
  }
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    ETag: etag,
    'X-Request-Id': crypto.randomUUID().slice(0, 8),
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/v1/') || pathname === '/transparencia' || pathname === '/health' || pathname === '/ready') {
    if (req.method !== 'GET' && req.method !== 'OPTIONS') {
      return sendJson(req, res, 405, { error: { code: 'method_not_allowed', message: 'Solo GET permitido' } });
    }
    const snap = await getSnapshot();
    if (pathname === '/health') return sendJson(req, res, 200, { status: 'ok', service: 'SILMA', mode: FIXTURE_MODE ?? 'live-dev' });
    if (pathname === '/ready') return sendJson(req, res, 200, { ready: snap.metadata.freshness !== 'sin_datos', freshness: snap.metadata.freshness });
    if (pathname === '/transparencia') {
      return sendJson(req, res, 200, {
        service: 'SILMA',
        service_version: '0.1.0-local-dev',
        api_version: 'v1',
        served_at: new Date().toISOString(),
        license: 'MIT',
        source: snap.metadata.snapshot?.source ?? { provider: 'Open-Meteo', license: 'CC BY 4.0' },
        disclaimer: snap.metadata.disclaimer,
      });
    }
    if (pathname === '/api/v1/provincias') return sendJson(req, res, 200, snap);
    if (pathname === '/api/v1/mapa') {
      return sendJson(req, res, 200, {
        type: 'FeatureCollection',
        metadata: snap.metadata,
        features: snap.provinces.map((p) => ({
          type: 'Feature',
          id: p.id,
          geometry: { type: 'Point', coordinates: [p.point.lon, p.point.lat] },
          properties: p,
        })),
      });
    }
    if (pathname === '/api/v1/alertas') {
      const alerts = snap.provinces.filter((p) => p.level === 'vigilancia' || p.level === 'umbral_alto');
      return sendJson(req, res, 200, { metadata: snap.metadata, count: alerts.length, alerts });
    }
    if (pathname === '/api/v1/umbrales') {
      return sendJson(req, res, 200, {
        metadata: snap.metadata,
        version: '0.1.0-demo',
        validated: false,
        default_mm_day: { yellow_mm: 7.5, red_mm: 15.0 },
      });
    }
    const provMatch = pathname.match(/^\/api\/v1\/provincias\/([a-z0-9-]+)$/);
    if (provMatch) {
      const found = snap.provinces.find((p) => p.id === provMatch[1]);
      if (!found) return sendJson(req, res, 404, { error: { code: 'not_found', message: 'Provincia no encontrada' } });
      return sendJson(req, res, 200, { metadata: snap.metadata, province: found });
    }
    return sendJson(req, res, 404, { error: { code: 'not_found', message: 'Ruta API desconocida' } });
  }

  // Archivos estáticos de public/
  let rel = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, SECURITY_HEADERS);
    res.end('Forbidden');
    return;
  }

  const target = fs.existsSync(safePath) && fs.statSync(safePath).isFile()
    ? safePath
    : path.join(PUBLIC_DIR, '404.html');
  const statusCode = target.endsWith('404.html') && rel !== '/404.html' ? 404 : 200;
  const ext = path.extname(target);
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
  });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`SILMA app dev server escuchando en http://127.0.0.1:${PORT} (modo: ${FIXTURE_MODE ?? 'live Open-Meteo'})`);
});
