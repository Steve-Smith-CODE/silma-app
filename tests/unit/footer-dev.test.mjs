import test from 'node:test';
import assert from 'node:assert/strict';

function fakeDoc() {
  const makeNode = (tag) => ({
    tag,
    attrs: new Map(),
    children: [],
    setAttribute(k, v) { this.attrs.set(k, v); },
    appendChild(c) { this.children.push(c); return c; },
  });
  return { createElement: makeNode, createTextNode: (text) => ({ type: 'text', text }) };
}

globalThis.document = fakeDoc();
const { buildDevLine } = await import('../../public/js/components/shell.js');

const text = (n) => (n.type === 'text' ? n.text : n.children.map(text).join(''));
const links = (n) => (n.tag === 'a' ? [n] : (n.children ?? []).flatMap(links));

test('la línea para desarrolladores enlaza la API REST, el análisis v2 y muestra el MCP', () => {
  const line = buildDevLine(() => 'https://silma-api.activoslabovalle.trade');
  assert.equal(line.attrs.get('class'), 'footer-dev');
  const hrefs = links(line).map((a) => a.attrs.get('href'));
  assert.deepEqual(hrefs, [
    'https://silma-api.activoslabovalle.trade/api/v1/provincias',
    'https://silma-api.activoslabovalle.trade/api/v2/analisis',
  ]);
  for (const a of links(line)) assert.equal(a.attrs.get('rel'), 'noopener noreferrer');
  assert.match(text(line), /Servidor MCP: https:\/\/silma-api\.activoslabovalle\.trade\/mcp/);
});

test('sin una URL de API válida no se muestra la línea (nunca un enlace roto)', () => {
  assert.equal(buildDevLine(() => { throw new Error('URL base de API no configurada'); }), null);
});

test('tarjeta de clima actual: tabla regional, una provincia, nulos como «—» y sin dato → null', async () => {
  const { buildCurrentWeatherCard, formatMeasure } = await import('../../public/js/components/ui.js');
  const actual = {
    valid_at: '2026-12-08T14:45:00Z', freshness: 'vigente', interval_minutes: 15,
    provinces: [
      { id: 'huamanga', name: 'Huamanga', capital: 'Ayacucho', precipitation_mm: 0.4, temperature_c: 13.8,
        relative_humidity_pct: 70, cloud_cover_pct: 90, wind_speed_kmh: 8.2 },
      { id: 'la-mar', name: 'La Mar', capital: 'San Miguel', precipitation_mm: null, temperature_c: null,
        relative_humidity_pct: null, cloud_cover_pct: null, wind_speed_kmh: null },
    ],
  };
  const all = text(buildCurrentWeatherCard(actual));
  assert.match(all, /Ahora en Ayacucho/);
  assert.match(all, /no medición de estación/);
  assert.match(all, /0\.4 mm/);
  assert.ok(!/0\.0 mm/.test(all), 'un faltante nunca se muestra como 0');
  const one = text(buildCurrentWeatherCard(actual, { provinceId: 'la-mar' }));
  assert.match(one, /Ahora en San Miguel/);
  assert.match(one, /Lluvia \(últimos 15 min\)—/);
  assert.equal(buildCurrentWeatherCard(actual, { provinceId: 'lima' }), null);
  assert.equal(buildCurrentWeatherCard(null), null);
  assert.equal(formatMeasure(Number.NaN, 'mm'), '—');
});
