// Componentes reutilizables de SILMA estilo Google Weather / Maps M3 (DOM seguro vía createEl/textContent).

import { createEl } from '../utils/dom.js';
import {
  MISSING_VALUE,
  formatDistanceKm,
  formatForecastDate,
  formatLimaDateTime,
  formatPrecipitation,
  getFreshnessBanner,
  getLevelDisplay,
} from '../utils/format.js';

export function buildIcon(name, filled = false) {
  return createEl(
    'span',
    { className: filled ? 'material-symbols-rounded filled' : 'material-symbols-rounded', 'aria-hidden': 'true' },
    [name],
  );
}

export function buildStatusChip(level, apiLabel) {
  const d = getLevelDisplay(level, apiLabel);
  return createEl('span', { className: 'status-chip', dataset: { level: d.level } }, [
    buildIcon(d.icon, true),
    createEl('span', {}, [d.label]),
  ]);
}

function chooseWeatherIcon(summary) {
  if (!summary.hasUsableData || !summary.maxProvince) return 'cloud_off';
  const mm = summary.maxProvince.precipitation_mm;
  if (mm >= 15) return 'thunderstorm';
  if (mm >= 7.5) return 'rainy';
  if (mm > 0) return 'water_drop';
  return 'partly_cloudy_day';
}

/**
 * Tarjeta hero meteorológica inspirada en Google Weather para S01.
 */
export function buildWeatherHero(summary, metadata) {
  const snap = metadata?.snapshot ?? null;
  const fresh = getFreshnessBanner(metadata);
  const maxProv = summary.maxProvince;
  const peakText = maxProv ? formatPrecipitation(maxProv.precipitation_mm, maxProv.unit) : MISSING_VALUE;
  const peakSubtitle = maxProv
    ? `Máximo regional hoy: ${maxProv.name} (${maxProv.capital ?? 'capital'})`
    : fresh.freshness === 'caducado'
      ? 'Último pronóstico caducado (mostrado en gris solo como referencia)'
      : 'Esperando la primera actualización automática del pronóstico';

  const heroMain = createEl('div', { className: 'weather-hero-main' }, [
    createEl('div', { className: 'weather-hero-icon' }, [buildIcon(chooseWeatherIcon(summary), true)]),
    createEl('div', {}, [
      createEl('div', { className: 't-label-md text-muted' }, ['AYACUCHO · PRONÓSTICO DIARIO (24 H)']),
      createEl('div', { className: 'weather-hero-metric' }, [peakText]),
      createEl('p', { className: 't-body-md text-muted', style: null }, [peakSubtitle]),
      createEl('div', { className: 'weather-hero-meta' }, [
        createEl('span', { className: 'meta-pill tabular-nums' }, [
          buildIcon('calendar_today'),
          `Fecha: ${formatForecastDate(snap?.forecast_date)}`,
        ]),
        createEl('span', { className: 'meta-pill' }, [buildIcon(fresh.icon), fresh.label]),
        createEl('span', { className: 'meta-pill' }, ['Open-Meteo · CC BY 4.0']),
      ]),
    ]),
  ]);

  const activeAlerts = summary.counts.umbral_alto + summary.counts.vigilancia;
  const summaryLine = !summary.hasUsableData
    ? 'Sin provincias evaluables en estado vigente.'
    : activeAlerts > 0
      ? `${activeAlerts} provincia(s) superan el umbral referencial de demostración.`
      : 'Todas las provincias se mantienen por debajo de 7.5 mm/día en el pronóstico vigente.';

  const heroSide = createEl('div', { className: 'weather-hero-side' }, [
    createEl('div', { className: 't-title-md' }, ['Estado regional referencial']),
    createEl('p', { className: 't-body-md text-muted' }, [summaryLine]),
    createEl('div', { className: 'filter-bar' }, [
      createEl('a', { className: 'btn btn-primary', href: 'mapa.html' }, [
        buildIcon('map'),
        createEl('span', {}, ['Explorar mapa']),
      ]),
      createEl('a', { className: 'btn btn-tonal', href: 'reportes.html' }, [
        buildIcon('bar_chart'),
        createEl('span', {}, ['Ver reporte diario']),
      ]),
    ]),
  ]);

  return createEl('article', { className: 'weather-hero' }, [heroMain, heroSide]);
}

export function buildKpiCards(summary, metadata) {
  const isNoData = metadata?.freshness === 'sin_datos';
  const val = (n) => (isNoData ? MISSING_VALUE : String(n));
  const defs = [
    { label: 'Total provincias', value: String(summary.counts.total || 11), icon: 'location_on', tone: 'primary' },
    { label: 'Normal', value: val(summary.counts.normal), icon: 'check_circle', tone: 'normal' },
    { label: 'Vigilancia', value: val(summary.counts.vigilancia), icon: 'warning', tone: 'vigilancia' },
    { label: 'Umbral alto', value: val(summary.counts.umbral_alto), icon: 'error', tone: 'umbral_alto' },
    { label: 'Sin datos', value: String(summary.counts.sin_datos), icon: 'help', tone: 'sin_datos' },
  ];

  return defs.map((item) =>
    createEl('article', { className: 'kpi-card', dataset: { tone: item.tone } }, [
      createEl('div', { className: 'kpi-head' }, [
        createEl('span', {}, [item.label]),
        createEl('span', { className: 'kpi-icon', dataset: { tone: item.tone } }, [buildIcon(item.icon, true)]),
      ]),
      createEl('div', { className: 'kpi-value tabular-nums' }, [item.value]),
    ]),
  );
}

export function buildKpiSkeletons() {
  return Array.from({ length: 5 }, () =>
    createEl('div', { className: 'kpi-card', 'aria-busy': 'true' }, [
      createEl('div', { className: 'skeleton', 'aria-hidden': 'true' }, ['\u00A0']),
      createEl('div', { className: 'skeleton kpi-value', 'aria-hidden': 'true' }, ['\u00A0']),
    ]),
  );
}

export function buildProvincesTable(provinces, metadata) {
  const freshness = getFreshnessBanner(metadata).label;
  const rows = provinces.map((p) =>
    createEl('tr', {}, [
      createEl('td', {}, [
        createEl('a', { href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [p.name]),
      ]),
      createEl('td', { className: 'text-muted' }, [p.capital ?? 'Por validar']),
      createEl('td', { className: 'tabular-nums' }, [formatPrecipitation(p.precipitation_mm, p.unit)]),
      createEl('td', {}, [buildStatusChip(p.level, p.level_label)]),
      createEl('td', { className: 'text-muted' }, [freshness]),
    ]),
  );

  return createEl('table', { className: 'data-table' }, [
    createEl('thead', {}, [
      createEl('tr', {}, [
        createEl('th', { scope: 'col' }, ['Provincia']),
        createEl('th', { scope: 'col' }, ['Capital']),
        createEl('th', { scope: 'col' }, ['Precipitación (24 h)']),
        createEl('th', { scope: 'col' }, ['Estado referencial']),
        createEl('th', { scope: 'col' }, ['Vigencia']),
      ]),
    ]),
    createEl('tbody', {}, rows),
  ]);
}

export function buildProvinceDrawerContent(p, metadata, { onCopyCoords } = {}) {
  const snap = metadata?.snapshot ?? null;
  const freshness = getFreshnessBanner(metadata).label;
  const coordsLabel = `${p.point.lat.toFixed(4)}, ${p.point.lon.toFixed(4)}`;

  const dl = createEl('dl', { className: 'kv-list' }, [
    createEl('dt', {}, ['Acumulado diario (24 h)']),
    createEl('dd', { className: 'tabular-nums' }, [formatPrecipitation(p.precipitation_mm, p.unit)]),
    createEl('dt', {}, ['UBIGEO (INEI)']),
    createEl('dd', { className: 'tabular-nums' }, [p.ubigeo ?? 'Por validar']),
    createEl('dt', {}, ['Umbrales (demo v0.1)']),
    createEl('dd', { className: 'tabular-nums' }, [
      `Vig. ≥ ${p.thresholds?.yellow_mm ?? 7.5} mm · Alto ≥ ${p.thresholds?.red_mm ?? 15} mm`,
    ]),
    createEl('dt', {}, ['Fecha de pronóstico']),
    createEl('dd', { className: 'tabular-nums' }, [formatForecastDate(snap?.forecast_date)]),
    createEl('dt', {}, ['Generado']),
    createEl('dd', { className: 'tabular-nums' }, [formatLimaDateTime(snap?.generated_at)]),
    createEl('dt', {}, ['Vigencia']),
    createEl('dd', {}, [freshness]),
    createEl('dt', {}, ['Celda de grilla']),
    createEl('dd', { className: 'tabular-nums' }, [p.grid ? formatDistanceKm(p.grid.distance_km) : MISSING_VALUE]),
    createEl('dt', {}, ['Fuente']),
    createEl('dd', {}, [`${snap?.source?.provider ?? 'Open-Meteo'} (${snap?.source?.license ?? 'CC BY 4.0'})`]),
  ]);

  const actions = [
    createEl('a', { className: 'btn btn-primary', href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [
      buildIcon('open_in_new'),
      createEl('span', {}, ['Ver detalle completo']),
    ]),
  ];

  if (onCopyCoords) {
    const copyBtn = createEl('button', { type: 'button', className: 'btn btn-outlined' }, [
      buildIcon('content_copy'),
      createEl('span', {}, ['Copiar coordenadas']),
    ]);
    copyBtn.addEventListener('click', () => onCopyCoords(coordsLabel, p.name));
    actions.push(copyBtn);
  }

  return [
    createEl('div', { className: 'card-header' }, [
      createEl('div', {}, [
        createEl('h2', { className: 't-headline-md' }, [p.name]),
        createEl('p', { className: 't-body-sm text-muted' }, [`Capital: ${p.capital ?? 'Por validar'}`]),
      ]),
      buildStatusChip(p.level, p.level_label),
    ]),
    dl,
    createEl('p', { className: 't-body-sm text-muted' }, [
      'Un punto no representa toda la provincia. Información referencial basada en pronóstico numérico.',
    ]),
    createEl('div', { className: 'filter-bar' }, actions),
  ];
}

export function buildEmptyState({ iconName, title, message, actionHref, actionLabel }) {
  const children = [
    buildIcon(iconName),
    createEl('h2', { className: 't-title-lg' }, [title]),
    createEl('p', { className: 't-body-md text-muted' }, [message]),
  ];
  if (actionHref && actionLabel) {
    children.push(createEl('a', { className: 'btn btn-tonal', href: actionHref }, [actionLabel]));
  }
  return createEl('div', { className: 'empty-state' }, children);
}
