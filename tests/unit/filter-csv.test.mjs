import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  normalizeText,
  filterAndSortProvinces,
  selectForComparison,
} from '../../public/js/utils/filter.js';
import { escapeCsvCell, buildDailyReportCsv } from '../../public/js/utils/csv.js';

const loadFixture = (name) =>
  JSON.parse(fs.readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));

test('búsqueda sin sensibilidad a tildes y orden por precipitación (nulos al final)', () => {
  const vig = loadFixture('vigente__provincias.json');
  assert.equal(normalizeText('Páucar del Sara Sara'), 'paucar del sara sara');

  const found = filterAndSortProvinces(vig.provinces, { query: 'paucar' });
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 'paucar-del-sara-sara');

  const high = filterAndSortProvinces(vig.provinces, {
    levels: ['umbral_alto'],
    sortBy: 'precipitation_desc',
  });
  assert.deepEqual(
    high.map((p) => p.id),
    ['lucanas', 'la-mar'],
  );

  const mixed = [
    { id: 'a', name: 'A', level: 'sin_datos', precipitation_mm: null },
    { id: 'b', name: 'B', level: 'normal', precipitation_mm: 0.0 },
    { id: 'c', name: 'C', level: 'vigilancia', precipitation_mm: 8.5 },
  ];
  const sorted = filterAndSortProvinces(mixed, { sortBy: 'precipitation_desc' });
  assert.deepEqual(
    sorted.map((p) => p.id),
    ['c', 'b', 'a'],
  );
});

test('selectForComparison valida rango 2..11 y elimina duplicados', () => {
  const vig = loadFixture('vigente__provincias.json');
  assert.equal(selectForComparison(vig.provinces, ['huamanga']).valid, false);
  const cmp = selectForComparison(vig.provinces, ['huamanga', 'huanta', 'huamanga', 'inexistente']);
  assert.equal(cmp.valid, true);
  assert.equal(cmp.count, 2);
});

test('CSV neutraliza fórmulas peligrosas y preserva sin_datos como guion', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('a,"b"'), '"a,""b"""');

  const sd = loadFixture('sin_datos__provincias.json');
  const csv = buildDailyReportCsv(sd.provinces, sd.metadata);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 12); // cabecera + 11 provincias
  assert.match(lines[1], /^huamanga,Huamanga,Por validar,—,mm,P1D,sin_datos/);
  assert.match(lines[1], /Open-Meteo,CC BY 4\.0/);
});
