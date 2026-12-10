import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMapController } from '../../public/js/modules/map-controller.js';

const loadFixture = (name) =>
  JSON.parse(fs.readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));

function createFakeLeaflet() {
  const state = {
    tileOptions: null,
    tileHandlers: {},
    clearCalls: 0,
    markers: [],
    removed: false,
  };

  const layerGroup = {
    addTo() {
      return this;
    },
    clearLayers() {
      state.clearCalls += 1;
      state.markers = [];
    },
  };

  const leaflet = {
    map() {
      return {
        remove() {
          state.removed = true;
        },
      };
    },
    tileLayer(url, options) {
      state.tileUrl = url;
      state.tileOptions = options;
      return {
        on(ev, fn) {
          state.tileHandlers[ev] = fn;
        },
        addTo() {
          return this;
        },
      };
    },
    layerGroup() {
      return layerGroup;
    },
    circleMarker(latlng, style) {
      const m = { latlng, style, tooltip: null, clickFn: null };
      return {
        bindTooltip(txt) {
          m.tooltip = txt;
          return this;
        },
        on(ev, fn) {
          if (ev === 'click') m.clickFn = fn;
          return this;
        },
        addTo() {
          state.markers.push(m);
          return this;
        },
      };
    },
  };

  return { leaflet, state };
}

test('map-controller renderiza 11 marcadores, reutiliza capa sin duplicar y atribuye OSM', () => {
  const { leaflet, state } = createFakeLeaflet();
  const selected = [];
  const tileErrors = [];
  const mapa = loadFixture('vigente__mapa.json');

  const ctrl = createMapController({
    leaflet,
    container: { id: 'map' },
    onSelectProvince: (p) => selected.push(p.id),
    onTileError: (e) => tileErrors.push(e),
  });

  assert.match(state.tileOptions.attribution, /OpenStreetMap/);

  assert.equal(ctrl.update(mapa), 11);
  assert.equal(state.markers.length, 11);
  assert.equal(state.clearCalls, 1);

  // Segunda actualización: clearLayers evita marcadores duplicados.
  assert.equal(ctrl.update(mapa), 11);
  assert.equal(state.markers.length, 11);
  assert.equal(state.clearCalls, 2);

  // Filtro por estado.
  assert.equal(ctrl.setLevelFilter(['umbral_alto']), 2);
  assert.equal(state.markers.length, 2);

  // Clic en marcador entrega propiedades al callback.
  state.markers[0].clickFn();
  assert.equal(selected.length, 1);

  // Error de tiles dispara callback de alternativa tabular.
  state.tileHandlers.tileerror(new Error('tile 503'));
  assert.equal(tileErrors.length, 1);
  assert.equal(ctrl.getStats().tileErrors, 1);

  ctrl.destroy();
  assert.equal(state.removed, true);
});

test('map-controller soporta capa coroplética de polígonos provinciales (setPolygons)', () => {
  const { leaflet } = createFakeLeaflet();
  let geoJsonCalls = 0;
  let broughtToBack = false;
  leaflet.geoJSON = (gj, opts) => {
    geoJsonCalls += 1;
    const styled = gj.features.map((f) => opts.style(f));
    assert.ok(styled.length === 1 && styled[0].fillOpacity > 0);
    return {
      addTo() {
        return this;
      },
      bringToBack() {
        broughtToBack = true;
      },
    };
  };
  const mapa = loadFixture('vigente__mapa.json');
  const ctrl = createMapController({ leaflet, container: { id: 'map-poly' } });
  ctrl.update(mapa);
  ctrl.setPolygons({
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: { id: 'huamanga', name: 'Huamanga' }, geometry: { type: 'Polygon', coordinates: [] } }],
  });
  assert.equal(geoJsonCalls, 1);
  assert.equal(broughtToBack, true);
  assert.equal(ctrl.getStats().hasPolygons, true);
  ctrl.destroy();
});
