// Controlador de mapa Leaflet desacoplado de la vista (fase 09.7).
// - Reutiliza una única LayerGroup y ejecuta clearLayers() en cada actualización (sin marcadores duplicados).
// - Configura atribución obligatoria de OpenStreetMap.
// - Expone manejador de error de tiles para activar alternativa tabular accesible.
// - Construye tooltips/popups solo con texto plano/DOM seguro (sin innerHTML de datos externos).

import { AYACUCHO_MAP } from '../config.js';
import { formatPrecipitation, getLevelDisplay } from '../utils/format.js';

export function createMapController({
  leaflet,
  container,
  onSelectProvince = () => {},
  onTileError = () => {},
} = {}) {
  if (!leaflet || !container) {
    throw new Error('Se requieren instancia de Leaflet y contenedor');
  }

  const map = leaflet.map(container, {
    center: AYACUCHO_MAP.center,
    zoom: AYACUCHO_MAP.zoom,
    minZoom: AYACUCHO_MAP.minZoom,
    maxZoom: AYACUCHO_MAP.maxZoom,
  });

  const tileLayer = leaflet.tileLayer(AYACUCHO_MAP.tileUrl, {
    attribution: AYACUCHO_MAP.tileAttribution,
    maxZoom: AYACUCHO_MAP.maxZoom,
  });

  let tileErrors = 0;
  tileLayer.on('tileerror', (err) => {
    tileErrors += 1;
    onTileError({ count: tileErrors, error: err });
  });
  tileLayer.addTo(map);

  const markersLayer = leaflet.layerGroup().addTo(map);
  let polygonsLayer = null;
  let polygonsGeoJson = null;
  let lastFeatures = [];
  let activeLevels = null;
  let renderedCount = 0;

  function renderPolygons(visibleById) {
    if (!polygonsGeoJson || typeof leaflet.geoJSON !== 'function') return;
    if (!polygonsLayer) {
      polygonsLayer = leaflet.layerGroup().addTo(map);
    }
    polygonsLayer.clearLayers();
    const layer = leaflet.geoJSON(polygonsGeoJson, {
      style(feature) {
        const id = feature?.properties?.id;
        const props = visibleById.get(id);
        if (!props) {
          return {
            color: '#9AA0A6',
            weight: 1.2,
            opacity: 0.45,
            fillColor: '#9AA0A6',
            fillOpacity: 0.06,
          };
        }
        const display = getLevelDisplay(props.level, props.level_label);
        return {
          color: display.stroke,
          weight: 2,
          opacity: 0.9,
          fillColor: display.fill,
          fillOpacity: 0.28,
        };
      },
      onEachFeature(feature, poly) {
        const id = feature?.properties?.id;
        const props = visibleById.get(id);
        if (!props) return;
        const display = getLevelDisplay(props.level, props.level_label);
        const precipText = formatPrecipitation(props.precipitation_mm, props.unit);
        if (typeof poly.bindTooltip === 'function') {
          poly.bindTooltip(`${props.name}: ${precipText} — ${display.label}`, { sticky: true });
        }
        if (typeof poly.on === 'function') {
          poly.on('mouseover', () => {
            if (typeof poly.setStyle === 'function') poly.setStyle({ fillOpacity: 0.46, weight: 2.8 });
          });
          poly.on('mouseout', () => {
            if (typeof poly.setStyle === 'function') poly.setStyle({ fillOpacity: 0.28, weight: 2 });
          });
          poly.on('click', () => onSelectProvince(props));
        }
      },
    });
    layer.addTo(polygonsLayer);
    if (typeof layer.bringToBack === 'function') {
      layer.bringToBack();
    }
  }

  function render() {
    markersLayer.clearLayers();
    renderedCount = 0;
    const visibleById = new Map();
    for (const feature of lastFeatures) {
      const props = feature?.properties;
      const coords = feature?.geometry?.coordinates;
      if (!props || !Array.isArray(coords) || coords.length < 2) continue;
      if (activeLevels && activeLevels.size > 0 && !activeLevels.has(props.level)) continue;
      visibleById.set(props.id, props);

      const [lon, lat] = coords;
      const display = getLevelDisplay(props.level, props.level_label);
      const precipText = formatPrecipitation(props.precipitation_mm, props.unit);

      const marker = leaflet.circleMarker([lat, lon], {
        radius: 10,
        fillColor: display.fill,
        color: display.stroke,
        weight: 2.5,
        fillOpacity: 0.92,
      });

      const summaryText = `${props.name}: ${precipText} — ${display.label}`;
      if (typeof marker.bindTooltip === 'function') {
        marker.bindTooltip(summaryText, { direction: 'top' });
      }
      if (typeof marker.on === 'function') {
        marker.on('click', () => onSelectProvince(props));
      }
      marker.addTo(markersLayer);
      renderedCount += 1;
    }
    renderPolygons(visibleById);
    return renderedCount;
  }

  return {
    update(geojson) {
      lastFeatures = Array.isArray(geojson?.features) ? geojson.features : [];
      return render();
    },
    setPolygons(geojson) {
      polygonsGeoJson = geojson && Array.isArray(geojson.features) ? geojson : null;
      return render();
    },
    setLevelFilter(levels) {
      activeLevels = levels && levels.length > 0 ? new Set(levels) : null;
      return render();
    },
    getStats() {
      return {
        totalFeatures: lastFeatures.length,
        renderedCount,
        tileErrors,
        hasPolygons: Boolean(polygonsGeoJson),
      };
    },
    destroy() {
      polygonsLayer?.clearLayers();
      markersLayer.clearLayers();
      map.remove();
    },
  };
}
