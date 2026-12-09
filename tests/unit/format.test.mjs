import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  MISSING_VALUE,
  formatPrecipitation,
  formatDistanceKm,
  formatLimaDateTime,
  formatForecastDate,
  getLevelDisplay,
  getFreshnessBanner,
  summarizeProvinces,
} from '../../public/js/utils/format.js';

const loadFixture = (name) =>
  JSON.parse(fs.readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));

test('formatPrecipitation nunca convierte null/undefined/NaN/negativo en 0', () => {
  assert.equal(formatPrecipitation(null), MISSING_VALUE);
  assert.equal(formatPrecipitation(undefined), MISSING_VALUE);
  assert.equal(formatPrecipitation(Number.NaN), MISSING_VALUE);
  assert.equal(formatPrecipitation(-1), MISSING_VALUE);
  assert.equal(formatPrecipitation(0), '0.0 mm');
  assert.equal(formatPrecipitation(12.44), '12.4 mm');
});

test('formatDistanceKm y fechas en America/Lima', () => {
  assert.equal(formatDistanceKm(null), MISSING_VALUE);
  assert.equal(formatDistanceKm(10.254), '10.25 km');
  assert.equal(formatForecastDate('2026-12-09'), '09/12/2026');
  assert.equal(formatForecastDate('invalido'), MISSING_VALUE);
  const lima = formatLimaDateTime('2026-12-08T15:00:00Z');
  assert.match(lima, /08\/12\/2026.*10:00.*hora de Lima/);
  assert.equal(formatLimaDateTime('no-fecha'), MISSING_VALUE);
});

test('getLevelDisplay devuelve icono y etiqueta textual (no solo color)', () => {
  const vig = getLevelDisplay('vigilancia', 'Vigilancia (referencial)');
  assert.equal(vig.icon, 'warning');
  assert.equal(vig.label, 'Vigilancia (referencial)');
  const fallback = getLevelDisplay('desconocido');
  assert.equal(fallback.level, 'sin_datos');
  assert.equal(fallback.icon, 'help');
});

test('summarizeProvinces con fixture vigente, caducado y sin_datos', () => {
  const vig = loadFixture('vigente__provincias.json');
  const sumVig = summarizeProvinces(vig.provinces, vig.metadata);
  assert.equal(sumVig.counts.total, 11);
  assert.equal(sumVig.counts.normal, 6);
  assert.equal(sumVig.counts.vigilancia, 3);
  assert.equal(sumVig.counts.umbral_alto, 2);
  assert.equal(sumVig.maxProvince.id, 'lucanas');
  assert.equal(sumVig.hasUsableData, true);

  const cad = loadFixture('caducado__provincias.json');
  const sumCad = summarizeProvinces(cad.provinces, cad.metadata);
  assert.equal(sumCad.counts.sin_datos, 11);
  assert.equal(sumCad.maxProvince, null);
  assert.equal(sumCad.hasUsableData, false);
  assert.equal(getFreshnessBanner(cad.metadata).showBanner, true);

  const sd = loadFixture('sin_datos__provincias.json');
  const sumSd = summarizeProvinces(sd.provinces, sd.metadata);
  assert.equal(sumSd.counts.sin_datos, 11);
  assert.equal(sumSd.maxProvince, null);
  assert.equal(sumSd.hasUsableData, false);
});
