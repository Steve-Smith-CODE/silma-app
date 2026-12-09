import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApiClient, scheduleRefresh, ApiError } from '../../public/js/services/api-client.js';

const fx = (n) => JSON.parse(readFileSync(new URL(`../fixtures/${n}.json`, import.meta.url), 'utf8'));

function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    const r = routes[new URL(url).pathname];
    if (!r) return new Response(JSON.stringify({ error: { code: 'not_found', message: 'x' } }), { status: 404 });
    const out = typeof r === 'function' ? await r(init) : r;
    return out instanceof Response ? out : new Response(JSON.stringify(out), {
      status: 200, headers: { ETag: 'W/"abc"', 'X-Request-Id': 'rid' },
    });
  };
  fn.calls = calls;
  return fn;
}

const BASE = 'https://api.test';

test('valida y devuelve el mapa de 11 provincias', async () => {
  const c = createApiClient({ baseUrl: BASE, fetchImpl: fakeFetch({ '/api/v1/mapa': fx('vigente__mapa') }) });
  const m = await c.getMapa();
  assert.equal(m.features.length, 11);
  assert.equal(m.metadata.freshness, 'vigente');
});

test('acepta estados caducado y sin_datos (null, nunca 0)', async () => {
  const c = createApiClient({ baseUrl: BASE, fetchImpl: fakeFetch({ '/api/v1/provincias': fx('sin_datos__provincias') }) });
  const p = await c.getProvincias();
  assert.ok(p.provinces.every((x) => x.precipitation_mm === null && x.level === 'sin_datos'));
});

test('rechaza respuestas con forma inválida', async () => {
  const bad = fx('vigente__mapa');
  bad.features.pop();
  const c = createApiClient({ baseUrl: BASE, fetchImpl: fakeFetch({ '/api/v1/mapa': bad }) });
  await assert.rejects(c.getMapa(), (e) => e instanceof ApiError && e.code === 'invalid_response');
});

test('rechaza precipitación negativa', async () => {
  const bad = fx('vigente__provincias');
  bad.provinces[0].precipitation_mm = -1;
  const c = createApiClient({ baseUrl: BASE, fetchImpl: fakeFetch({ '/api/v1/provincias': bad }) });
  await assert.rejects(c.getProvincias(), /precipitación/);
});

test('propaga errores estructurados de la API', async () => {
  const c = createApiClient({ baseUrl: BASE, fetchImpl: fakeFetch({}) });
  await assert.rejects(c.getProvincia('lima'), (e) => e.status === 404 && e.code === 'not_found');
});

test('valida el ID antes de llamar', async () => {
  const f = fakeFetch({});
  const c = createApiClient({ baseUrl: BASE, fetchImpl: f });
  await assert.rejects(c.getProvincia('../admin'), (e) => e.code === 'invalid_id');
  assert.equal(f.calls.length, 0);
});

test('JSON inválido', async () => {
  const c = createApiClient({ baseUrl: BASE, fetchImpl: fakeFetch({ '/api/v1/mapa': new Response('{no', { status: 200 }) }) });
  await assert.rejects(c.getMapa(), (e) => e.code === 'invalid_json');
});

test('single-flight: sin solicitudes superpuestas', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const f = fakeFetch({ '/api/v1/mapa': async () => { await gate; return fx('vigente__mapa'); } });
  const c = createApiClient({ baseUrl: BASE, fetchImpl: f });
  const a = c.getMapa();
  const b = c.getMapa();
  release();
  await Promise.all([a, b]);
  assert.equal(f.calls.length, 1);
});

test('ETag: envía If-None-Match y usa caché con 304', async () => {
  let n = 0;
  const f = fakeFetch({ '/api/v1/mapa': (init) => (n++ === 0 ? fx('vigente__mapa') : (assert.equal(init.headers['If-None-Match'], 'W/"abc"'), new Response(null, { status: 304 }))) });
  const c = createApiClient({ baseUrl: BASE, fetchImpl: f });
  await c.getMapa();
  const second = await c.getMapa();
  assert.equal(second._fromCache, true);
  assert.equal(second.features.length, 11);
});

test('timeout cancela la solicitud', async () => {
  const f = (url, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('abort'))));
  const c = createApiClient({ baseUrl: BASE, fetchImpl: f, timeoutMs: 20 });
  await assert.rejects(c.getMapa(), (e) => e.code === 'timeout');
});

test('cancelación externa', async () => {
  const f = (url, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(new Error('abort'))));
  const c = createApiClient({ baseUrl: BASE, fetchImpl: f });
  const ac = new AbortController();
  const p = c.getMapa({ signal: ac.signal });
  ac.abort();
  await assert.rejects(p, (e) => e.code === 'aborted');
});

test('refresco: intervalo, pestaña oculta y backoff', async () => {
  const pending = [];
  const timers = { setTimeout: (fn, ms) => { pending.push({ fn, ms }); return pending.length; }, clearTimeout: () => {} };
  let vis = 'visible';
  let fail = true;
  const s = scheduleRefresh(async () => { if (fail) throw new Error('x'); }, { intervalMs: 1000, visibility: () => vis, timers });
  assert.equal(pending[0].ms, 1000);
  await pending.shift().fn();
  assert.equal(s.failures, 1);
  assert.equal(pending[0].ms, 2000, 'backoff exponencial');
  fail = false;
  vis = 'hidden';
  await pending.shift().fn();
  assert.equal(s.failures, 0);
  assert.equal(pending[0].ms, 4000, 'más lento con pestaña oculta');
  s.stop();
});
