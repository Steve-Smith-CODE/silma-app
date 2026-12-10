import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'dev-server.mjs');

function startServer(port, fixture) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [SERVER_PATH, `--port=${port}`, `--fixture=${fixture}`], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    const timer = setTimeout(() => {
      proc.kill();
      reject(new Error(`Timeout iniciando dev-server (${fixture}): ${out}`));
    }, 6000);
    proc.stdout.on('data', (chunk) => {
      out += chunk.toString();
      if (out.includes(`127.0.0.1:${port}`)) {
        clearTimeout(timer);
        resolve(proc);
      }
    });
    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function stopServer(proc) {
  if (!proc || proc.killed) return;
  proc.kill();
  await new Promise((r) => proc.once('exit', r));
}

test('dev-server modo vigente: páginas HTML5, cabeceras de seguridad, REST, ETag/304, 404 y 405', async () => {
  const port = 18791;
  const proc = await startServer(port, 'vigente');
  const base = `http://127.0.0.1:${port}`;
  try {
    // 1. Todas las páginas HTML5 + cabeceras de seguridad
    for (const p of ['/', '/mapa.html', '/provincias.html', '/alertas.html', '/reportes.html', '/transparencia.html', '/acerca.html']) {
      const res = await fetch(base + p);
      assert.equal(res.status, 200, `Esperado 200 en ${p}`);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('x-frame-options'), 'DENY');
      assert.match(res.headers.get('content-security-policy') || '', /script-src 'self'/);
    }

    // 2. Ruta inexistente -> 404 con página 404.html
    const nf = await fetch(base + '/no-existe');
    assert.equal(nf.status, 404);
    assert.match(await nf.text(), /Página no encontrada/);

    // 3. REST /api/v1/mapa + ETag -> 304 Not Modified
    const m1 = await fetch(base + '/api/v1/mapa');
    assert.equal(m1.status, 200);
    const etag = m1.headers.get('etag');
    assert.ok(etag, 'Debe devolver ETag');
    const geo = await m1.json();
    assert.equal(geo.type, 'FeatureCollection');
    assert.equal(geo.features.length, 11);
    assert.equal(geo.metadata.freshness, 'vigente');

    const m2 = await fetch(base + '/api/v1/mapa', { headers: { 'If-None-Match': etag } });
    assert.equal(m2.status, 304);

    // 4. Provincias, detalle, alertas, umbrales, transparencia, health, ready
    const prov = await fetch(base + '/api/v1/provincias/huamanga');
    assert.equal(prov.status, 200);
    assert.equal((await prov.json()).province.id, 'huamanga');

    const alerts = await fetch(base + '/api/v1/alertas');
    assert.equal(alerts.status, 200);
    const alertsBody = await alerts.json();
    assert.equal(alertsBody.count, 5); // 2 umbral_alto + 3 vigilancia en fixture vigente

    const ready = await fetch(base + '/ready');
    assert.equal((await ready.json()).ready, true);

    // 4b. API v2.0 (/api/v2/analisis) + polígonos provinciales GeoJSON
    const v2Res = await fetch(base + '/api/v2/analisis');
    assert.equal(v2Res.status, 200);
    const v2 = await v2Res.json();
    assert.match(v2.schema_version, /^2\.1\./);
    assert.ok(['vigente', 'retrasado', 'caducado'].includes(v2.freshness), 'v2 informa su vigencia');
    assert.equal(v2.provinces.huamanga.saturation_context, undefined, 'sin inferencia de saturación del suelo');
    assert.ok(v2.provinces.huamanga.daily_14d.every((d) => typeof d.level === 'string'), 'nivel diario viene de la API');
    assert.equal(Object.keys(v2.provinces).length, 11);
    assert.equal(v2.provinces.huamanga.daily_14d.length, 14);
    assert.equal(v2.provinces.huamanga.hourly_24h.length, 24);
    assert.equal(v2.provinces.huamanga.multipoint.stations.length, 3);
    assert.ok(v2.enso && typeof v2.enso.phase === 'string');

    const polyRes = await fetch(base + '/assets/geojson/ayacucho-provincias.geojson');
    assert.equal(polyRes.status, 200);
    const polyGeo = await polyRes.json();
    assert.equal(polyGeo.type, 'FeatureCollection');
    assert.equal(polyGeo.features.length, 11);

    // 5. Método no permitido -> 405 y provincia desconocida -> 404
    const postRes = await fetch(base + '/api/v1/mapa', { method: 'POST' });
    assert.equal(postRes.status, 405);
    const badProv = await fetch(base + '/api/v1/provincias/no-existe');
    assert.equal(badProv.status, 404);
  } finally {
    await stopServer(proc);
  }
});

test('dev-server modo caducado y sin_datos: conserva caducidad y nunca convierte null en 0', async () => {
  const portCad = 18792;
  const procCad = await startServer(portCad, 'caducado');
  try {
    const res = await fetch(`http://127.0.0.1:${portCad}/api/v1/provincias`);
    const body = await res.json();
    assert.equal(body.metadata.freshness, 'caducado');
    assert.ok(body.provinces.every((p) => p.level === 'sin_datos'));
  } finally {
    await stopServer(procCad);
  }

  const portSd = 18793;
  const procSd = await startServer(portSd, 'sin_datos');
  try {
    const res = await fetch(`http://127.0.0.1:${portSd}/api/v1/provincias`);
    const body = await res.json();
    assert.equal(body.metadata.freshness, 'sin_datos');
    assert.ok(body.provinces.every((p) => p.precipitation_mm === null && p.level === 'sin_datos'));
    const ready = await fetch(`http://127.0.0.1:${portSd}/ready`);
    assert.equal((await ready.json()).ready, false);
  } finally {
    await stopServer(procSd);
  }
});
