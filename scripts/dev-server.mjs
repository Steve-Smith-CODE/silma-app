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
const THRESHOLDS_CFG = path.resolve(ROOT, '..', 'api', 'config', 'thresholds.json');
const STATIONS_V2_CFG = path.resolve(ROOT, '..', 'api', 'config', 'stations_v2.json');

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
  '.geojson': 'application/geo+json; charset=utf-8',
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

function classify(mm, yellow = 7.5, red = 15.0) {
  if (mm === null || mm === undefined || !Number.isFinite(mm)) return ['sin_datos', 'Sin datos'];
  if (mm >= red) return ['umbral_alto', 'Umbral alto (P95 climatológico)'];
  if (mm >= yellow) return ['vigilancia', 'Vigilancia (P90 climatológico)'];
  return ['normal', 'Normal'];
}

let cachedSnapshot = null;
let cachedAtMs = 0;
let cachedV2 = null;
let cachedV2AtMs = 0;

function round1(v) {
  return Math.round(v * 10) / 10;
}

function parseNoaaOni(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('SEAS'));
  const last = lines[lines.length - 1];
  if (last) {
    const parts = last.split(/\s+/);
    if (parts.length >= 4) {
      const anom = Number(parts[3]);
      if (Number.isFinite(anom)) {
        const phase = anom >= 0.5 ? 'El Niño' : anom <= -0.5 ? 'La Niña' : 'Neutro';
        const abs = Math.abs(anom);
        const intensity =
          abs >= 2.0 ? 'Muy fuerte' : abs >= 1.5 ? 'Fuerte' : abs >= 1.0 ? 'Moderado' : abs >= 0.5 ? 'Débil' : 'Sin evento';
        return {
          available: true,
          season: `${parts[0]} ${parts[1]}`,
          anomaly_c: Math.round(anom * 100) / 100,
          phase,
          intensity,
          source: 'NOAA CPC (Oceanic Niño Index)',
          url: 'https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt',
        };
      }
    }
  }
  return {
    available: false,
    phase: 'No disponible',
    source: 'NOAA CPC (Oceanic Niño Index)',
    url: 'https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt',
  };
}

function buildFixtureV2(snap) {
  const nowIso = snap.metadata?.served_at ?? new Date().toISOString();
  const baseDateStr = snap.metadata?.snapshot?.forecast_date ?? '2026-12-09';
  const baseDate = new Date(`${baseDateStr}T12:00:00Z`);
  const provincesMap = {};
  for (const p of snap.provinces) {
    const today = Number.isFinite(p.precipitation_mm) ? p.precipitation_mm : 0;
    const p90 = p.thresholds?.yellow_mm ?? 10.0;
    const p95 = p.thresholds?.red_mm ?? 13.0;
    const daily_14d = [];
    for (let d = -7; d <= 6; d += 1) {
      const dt = new Date(baseDate.getTime() + d * 86400_000).toISOString().slice(0, 10);
      const val = d === 0 ? today : round1(Math.max(0, today * (0.45 + ((Math.abs(d) * 17) % 10) * 0.08)));
      daily_14d.push({ date: dt, mm: val, is_past: d < 0, is_today: d === 0 });
    }
    const hourly_24h = Array.from({ length: 24 }, (_, h) => ({
      hour: `${String(h).padStart(2, '0')}:00`,
      mm: h >= 14 && h <= 19 ? round1(today / 6) : 0,
      prob_pct: h >= 14 && h <= 19 ? 65 : 15,
    }));
    const past7 = round1(daily_14d.filter((x) => x.is_past).reduce((a, b) => a + b.mm, 0));
    const ant72 = round1(daily_14d.slice(4, 7).reduce((a, b) => a + b.mm, 0));
    const next7 = round1(daily_14d.filter((x) => !x.is_past).reduce((a, b) => a + b.mm, 0));
    const highMm = round1(today * 1.25);
    const valMm = round1(today * 0.85);
    provincesMap[p.id] = {
      id: p.id,
      today_mm: round1(today),
      level: p.level,
      level_label: p.level_label,
      antecedent_72h_mm: ant72,
      saturation_context: ant72 >= p95 * 2 ? 'alta' : ant72 >= p90 ? 'moderada' : 'baja',
      past_7d_mm: past7,
      next_7d_mm: next7,
      multipoint: {
        min_mm: Math.min(today, highMm, valMm),
        avg_mm: round1((today + highMm + valMm) / 3),
        max_mm: Math.max(today, highMm, valMm),
        stations: [
          { role: 'capital', label: p.capital ?? p.name, lat: p.point.lat, lon: p.point.lon, elevation_m: 2760, today_mm: round1(today) },
          { role: 'zona_alta', label: `Zona alta ${p.name}`, lat: round1(p.point.lat - 0.12), lon: round1(p.point.lon - 0.08), elevation_m: 3920, today_mm: highMm },
          { role: 'valle', label: `Valle ${p.name}`, lat: round1(p.point.lat + 0.1), lon: round1(p.point.lon + 0.09), elevation_m: 2150, today_mm: valMm },
        ],
      },
      climatology: {
        period: '1991-2020',
        annual_mean_mm: 1080.0,
        p90_wet_mm: p90,
        p95_wet_mm: p95,
        max_1991_2020_mm: 32.5,
      },
      daily_14d,
      hourly_24h,
    };
  }
  return {
    schema_version: '2.0.0',
    generated_at: nowIso,
    forecast_date: baseDateStr,
    sources: {
      forecast: 'Open-Meteo Forecast API (CC BY 4.0) — 33 puntos (3 por provincia), 14 días + curva horaria 24 h',
      climatology: 'ERA5-Land Reanalysis via Open-Meteo Historical Archive (1991-2020)',
      enso: 'NOAA CPC Oceanic Niño Index (ONI)',
      boundaries: 'INEI / MINAM (GeoJSON provincial Ayacucho)',
    },
    disclaimer:
      'Información técnico-científica de código abierto (SILMA v2.0). Complementa el análisis referencial y NO sustituye los avisos oficiales de SENAMHI, INDECI o CENEPRED.',
    enso: {
      available: true,
      season: 'SON 2026',
      anomaly_c: 2.73,
      phase: 'El Niño',
      intensity: 'Muy fuerte',
      source: 'NOAA CPC (Oceanic Niño Index)',
      url: 'https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt',
    },
    provinces: provincesMap,
  };
}

async function getAnalisisV2(snap) {
  if (FIXTURE_MODE || !fs.existsSync(STATIONS_V2_CFG)) {
    return buildFixtureV2(snap);
  }
  const THREE_HOURS = 3 * 60 * 60 * 1000;
  if (cachedV2 && Date.now() - cachedV2AtMs < THREE_HOURS) {
    return cachedV2;
  }
  try {
    const cfg = JSON.parse(fs.readFileSync(STATIONS_V2_CFG, 'utf8'));
    const allLats = [];
    const allLons = [];
    const capLats = [];
    const capLons = [];
    for (const p of cfg.provinces) {
      capLats.push(p.stations[0].lat.toFixed(4));
      capLons.push(p.stations[0].lon.toFixed(4));
      for (const s of p.stations) {
        allLats.push(s.lat.toFixed(4));
        allLons.push(s.lon.toFixed(4));
      }
    }
    const dailyUrl = `https://api.open-meteo.com/v1/forecast?latitude=${allLats.join(',')}&longitude=${allLons.join(',')}&daily=precipitation_sum&past_days=7&forecast_days=7&timezone=America%2FLima`;
    const hourlyUrl = `https://api.open-meteo.com/v1/forecast?latitude=${capLats.join(',')}&longitude=${capLons.join(',')}&hourly=precipitation,precipitation_probability&forecast_days=1&timezone=America%2FLima`;
    const oniUrl = 'https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt';

    const [dailyRes, hourlyRes, oniRes] = await Promise.all([
      fetch(dailyUrl, { headers: { Accept: 'application/json' } }),
      fetch(hourlyUrl, { headers: { Accept: 'application/json' } }).catch(() => null),
      fetch(oniUrl).catch(() => null),
    ]);
    if (!dailyRes.ok) throw new Error(`Open-Meteo v2 HTTP ${dailyRes.status}`);
    const dailyItems = await dailyRes.json();
    const hourlyItems = hourlyRes && hourlyRes.ok ? await hourlyRes.json() : [];
    const enso = oniRes && oniRes.ok ? parseNoaaOni(await oniRes.text()) : { available: false, phase: 'No disponible', source: 'NOAA CPC (Oceanic Niño Index)', url: oniUrl };

    const provincesMap = {};
    let offset = 0;
    let forecastDate = '';
    for (let pIdx = 0; pIdx < cfg.provinces.length; pIdx += 1) {
      const p = cfg.provinces[pIdx];
      const count = p.stations.length;
      const capItem = dailyItems[offset];
      const dates = capItem.daily.time;
      const capVals = capItem.daily.precipitation_sum.map((v) => Math.max(0, Number(v ?? 0)));
      const todayIdx = dates.length >= 8 ? 7 : 0;
      if (!forecastDate) forecastDate = dates[todayIdx];

      let past7 = 0;
      let ant72 = 0;
      let next7 = 0;
      const daily_14d = dates.map((d, i) => {
        const mm = capVals[i] ?? 0;
        if (i < todayIdx) {
          past7 += mm;
          if (i >= todayIdx - 3) ant72 += mm;
        } else {
          next7 += mm;
        }
        return { date: d, mm: round1(mm), is_past: i < todayIdx, is_today: i === todayIdx };
      });

      const stationsOut = p.stations.map((st, sI) => {
        const it = dailyItems[offset + sI];
        const mm = Math.max(0, Number(it.daily.precipitation_sum[todayIdx] ?? 0));
        return {
          role: st.role,
          label: st.label,
          lat: st.lat,
          lon: st.lon,
          elevation_m: Math.round(Number(it.elevation ?? 0)),
          today_mm: round1(mm),
        };
      });
      const vals = stationsOut.map((s) => s.today_mm);
      const capToday = capVals[todayIdx] ?? 0;
      const [level, level_label] = classify(capToday, p.p90_wet_mm, p.p95_wet_mm);

      const hItem = hourlyItems[pIdx];
      const hourly_24h = hItem?.hourly?.time
        ? hItem.hourly.time.slice(0, 24).map((t, i) => ({
            hour: t.split('T')[1] ?? t,
            mm: round1(Math.max(0, Number(hItem.hourly.precipitation?.[i] ?? 0))),
            prob_pct: Number(hItem.hourly.precipitation_probability?.[i] ?? 0),
          }))
        : [];

      provincesMap[p.id] = {
        id: p.id,
        today_mm: round1(capToday),
        level,
        level_label,
        antecedent_72h_mm: round1(ant72),
        saturation_context: ant72 >= p.p95_wet_mm * 2 ? 'alta' : ant72 >= p.p90_wet_mm ? 'moderada' : 'baja',
        past_7d_mm: round1(past7),
        next_7d_mm: round1(next7),
        multipoint: {
          min_mm: round1(Math.min(...vals)),
          avg_mm: round1(vals.reduce((a, b) => a + b, 0) / vals.length),
          max_mm: round1(Math.max(...vals)),
          stations: stationsOut,
        },
        climatology: {
          period: cfg.climatology_period,
          annual_mean_mm: p.annual_mean_mm,
          p90_wet_mm: p.p90_wet_mm,
          p95_wet_mm: p.p95_wet_mm,
          max_1991_2020_mm: p.max_1991_2020_mm,
        },
        daily_14d,
        hourly_24h,
      };
      offset += count;
    }

    cachedV2 = {
      schema_version: '2.0.0',
      generated_at: new Date().toISOString(),
      forecast_date: forecastDate,
      sources: {
        forecast: 'Open-Meteo Forecast API (CC BY 4.0) — 33 puntos (3 por provincia), 14 días + curva horaria 24 h',
        climatology: cfg.climatology_source,
        enso: 'NOAA CPC Oceanic Niño Index (ONI)',
        boundaries: 'INEI / MINAM (GeoJSON provincial Ayacucho)',
      },
      disclaimer:
        'Información técnico-científica de código abierto (SILMA v2.0). Complementa el análisis referencial y NO sustituye los avisos oficiales de SENAMHI, INDECI o CENEPRED.',
      enso,
      provinces: provincesMap,
    };
    cachedV2AtMs = Date.now();
    return cachedV2;
  } catch {
    return buildFixtureV2(snap);
  }
}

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
  const thCfg = fs.existsSync(THRESHOLDS_CFG) ? JSON.parse(fs.readFileSync(THRESHOLDS_CFG, 'utf8')) : null;
  const lats = catalog.map((p) => p.lat.toFixed(4)).join(',');
  const lons = catalog.map((p) => p.lon.toFixed(4)).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&daily=precipitation_sum&timezone=America%2FLima&forecast_days=1`;

  try {
    const resp = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'SILMA-dev/2.0' } });
    if (!resp.ok) throw new Error(`Open-Meteo HTTP ${resp.status}`);
    const items = await resp.json();
    if (!Array.isArray(items) || items.length !== 11) throw new Error('Lote inválido');

    const nowIso = new Date().toISOString();
    const forecastDate = items[0].daily.time[0];
    const provinces = catalog.map((p, i) => {
      const it = items[i];
      const mm = it.daily.precipitation_sum[0];
      const ov = thCfg?.province_overrides?.[p.id];
      const yMm = ov?.yellow_mm ?? thCfg?.default_mm_day?.yellow_mm ?? 7.5;
      const rMm = ov?.red_mm ?? thCfg?.default_mm_day?.red_mm ?? 15.0;
      const [level, levelLabel] = classify(mm, yMm, rMm);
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
        thresholds: { yellow_mm: yMm, red_mm: rMm },
      };
    });

    cachedSnapshot = {
      metadata: {
        service: 'SILMA',
        service_version: '2.0.0-local-dev',
        api_version: 'v1',
        data_kind: 'forecast',
        freshness: 'vigente',
        served_at: nowIso,
        request_id: crypto.randomUUID().slice(0, 8),
        disclaimer:
          'Información técnico-científica referencial (SILMA v2.0). Complementa el análisis local y no sustituye los avisos oficiales de SENAMHI, INDECI o CENEPRED.',
        warning: null,
        snapshot: {
          id: `local-${Date.now()}`,
          schema_version: '1.0.0',
          generated_at: nowIso,
          forecast_date: forecastDate,
          age_minutes: 0,
          timezone: 'America/Lima',
          thresholds_version: thCfg?.version ?? '2.0.0',
          thresholds_validated: Boolean(thCfg?.validated),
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

  if (
    pathname.startsWith('/api/v1/') ||
    pathname === '/api/v2/analisis' ||
    pathname === '/transparencia' ||
    pathname === '/health' ||
    pathname === '/ready'
  ) {
    if (req.method !== 'GET' && req.method !== 'OPTIONS') {
      return sendJson(req, res, 405, { error: { code: 'method_not_allowed', message: 'Solo GET permitido' } });
    }
    const snap = await getSnapshot();
    if (pathname === '/api/v2/analisis') {
      const v2 = await getAnalisisV2(snap);
      return sendJson(req, res, 200, v2);
    }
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
