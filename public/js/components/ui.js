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
  const { precipitation_mm: mm, level } = summary.maxProvince;
  if (level === 'umbral_alto') return 'thunderstorm';
  if (level === 'vigilancia') return 'rainy';
  if (Number.isFinite(mm) && mm > 0) return 'water_drop';
  return 'partly_cloudy_day';
}

export function buildEnsoPill(enso) {
  if (!enso || !enso.available) return null;
  const sign = enso.anomaly_c > 0 ? '+' : '';
  const txt = `NOAA ONI: ${enso.phase} (${sign}${enso.anomaly_c.toFixed(2)} °C · ${enso.season})`;
  return createEl(
    'span',
    {
      className: 'meta-pill meta-pill-enso tabular-nums',
      dataset: { phase: enso.phase },
      title: `${enso.source} — Intensidad: ${enso.intensity}`,
    },
    [buildIcon('public'), txt],
  );
}

/**
 * Tarjeta hero meteorológica inspirada en Google Weather para S01.
 */
export function buildWeatherHero(summary, metadata, v2 = null) {
  const snap = metadata?.snapshot ?? null;
  const fresh = getFreshnessBanner(metadata);
  const maxProv = summary.maxProvince;
  const peakText = maxProv ? formatPrecipitation(maxProv.precipitation_mm, maxProv.unit) : MISSING_VALUE;
  const peakSubtitle = maxProv
    ? `Máximo regional hoy: ${maxProv.name} (${maxProv.capital ?? 'capital'})`
    : fresh.freshness === 'caducado'
      ? 'Último pronóstico caducado (mostrado en gris solo como referencia)'
      : 'Esperando la primera actualización automática del pronóstico';

  const metaPills = [
    createEl('span', { className: 'meta-pill tabular-nums' }, [
      buildIcon('calendar_today'),
      `Fecha: ${formatForecastDate(snap?.forecast_date)}`,
    ]),
    createEl('span', { className: 'meta-pill' }, [buildIcon(fresh.icon), fresh.label]),
    createEl('span', { className: 'meta-pill' }, [
      snap?.thresholds_validated ? 'ERA5 1991–2020 (P90/P95) · 33 pts' : 'Open-Meteo · CC BY 4.0',
    ]),
  ];
  const ensoPill = buildEnsoPill(v2?.enso);
  if (ensoPill) metaPills.push(ensoPill);
  if (v2?.warning) {
    metaPills.push(createEl('span', { className: 'meta-pill', role: 'status', dataset: { freshness: v2.freshness } }, [v2.warning]));
  }

  const heroMain = createEl('div', { className: 'weather-hero-main' }, [
    createEl('div', { className: 'weather-hero-icon' }, [buildIcon(chooseWeatherIcon(summary), true)]),
    createEl('div', {}, [
      createEl('div', { className: 't-label-md text-muted' }, ['AYACUCHO · MONITOREO MULTIPUNTO (24 H)']),
      createEl('div', { className: 'weather-hero-metric' }, [peakText]),
      createEl('p', { className: 't-body-md text-muted' }, [peakSubtitle]),
      createEl('div', { className: 'weather-hero-meta' }, metaPills),
    ]),
  ]);

  const activeAlerts = summary.counts.umbral_alto + summary.counts.vigilancia;
  const summaryLine = !summary.hasUsableData
    ? 'Sin provincias evaluables en estado vigente.'
    : activeAlerts > 0
      ? `${activeAlerts} provincia(s) superan su percentil climatológico P90/P95 (ERA5 1991–2020).`
      : 'Las 11 provincias se mantienen por debajo de su percentil climatológico P90 vigente.';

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

export function buildProvinceDrawerContent(p, metadata, { onCopyCoords, v2Prov = null } = {}) {
  const snap = metadata?.snapshot ?? null;
  const freshness = getFreshnessBanner(metadata).label;
  const coordsLabel = `${p.point.lat.toFixed(4)}, ${p.point.lon.toFixed(4)}`;
  const isCalibrated = Boolean(snap?.thresholds_validated || v2Prov?.climatology);
  const yMm = v2Prov?.climatology?.p90_wet_mm ?? p.thresholds?.yellow_mm ?? null;
  const rMm = v2Prov?.climatology?.p95_wet_mm ?? p.thresholds?.red_mm ?? null;

  const dlItems = [
    createEl('dt', {}, ['Acumulado diario (24 h)']),
    createEl('dd', { className: 'tabular-nums' }, [formatPrecipitation(p.precipitation_mm, p.unit)]),
    createEl('dt', {}, ['UBIGEO (INEI)']),
    createEl('dd', { className: 'tabular-nums' }, [p.ubigeo ?? 'Por validar']),
    createEl('dt', {}, [isCalibrated ? 'Umbrales ERA5 (P90/P95)' : 'Umbrales (demo v0.1)']),
    createEl('dd', { className: 'tabular-nums' }, [`Vig. ≥ ${formatPrecipitation(yMm)} · Alto ≥ ${formatPrecipitation(rMm)}`]),
  ];

  if (v2Prov?.multipoint) {
    dlItems.push(
      createEl('dt', {}, ['Gradiente multipunto (3 pts)']),
      createEl('dd', { className: 'tabular-nums' }, [
        `${formatPrecipitation(v2Prov.multipoint.min_mm)} – ${formatPrecipitation(v2Prov.multipoint.max_mm)} (prom. ${formatPrecipitation(v2Prov.multipoint.avg_mm)})`,
      ]),
      createEl('dt', {}, ['Lluvia previa (72 h)']),
      createEl('dd', { className: 'tabular-nums' }, [
        `${formatPrecipitation(v2Prov.antecedent_72h_mm)}${v2Prov.antecedent_72h_ge_p90 ? ' · ≥ P90 diario' : ''}`,
      ]),
    );
  }

  dlItems.push(
    createEl('dt', {}, ['Fecha de pronóstico']),
    createEl('dd', { className: 'tabular-nums' }, [formatForecastDate(snap?.forecast_date)]),
    createEl('dt', {}, ['Generado']),
    createEl('dd', { className: 'tabular-nums' }, [formatLimaDateTime(snap?.generated_at)]),
    createEl('dt', {}, ['Vigencia']),
    createEl('dd', {}, [freshness]),
    createEl('dt', {}, ['Celda de grilla']),
    createEl('dd', { className: 'tabular-nums' }, [p.grid ? formatDistanceKm(p.grid.distance_km) : MISSING_VALUE]),
  );

  const dl = createEl('dl', { className: 'kv-list' }, dlItems);

  const actions = [
    createEl('a', { className: 'btn btn-primary', href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [
      buildIcon('open_in_new'),
      createEl('span', {}, ['Ver detalle 14 d + 24 h']),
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
      'Análisis multipunto de código abierto (SILMA v2.0). Complementa el monitoreo; no sustituye a SENAMHI, INDECI o CENEPRED.',
    ]),
    createEl('div', { className: 'filter-bar' }, actions),
  ];
}

export function buildHourly24hCard(hourly24h) {
  const items = Array.isArray(hourly24h) ? hourly24h : [];
  if (items.length === 0) return null;
  const maxMm = Math.max(2, ...items.map((h) => (Number.isFinite(h.mm) ? h.mm : 0)));

  const strip = createEl(
    'div',
    { className: 'hourly-strip', role: 'list', tabindex: '0', 'aria-label': 'Pronóstico horario de lluvia para las próximas 24 horas' },
    items.map((h) => {
      const has = Number.isFinite(h.mm);
      const mm = has ? h.mm : 0;
      const pct = Math.min(100, Math.round((mm / maxMm) * 100));
      const bar = createEl('div', { className: 'hourly-bar', dataset: { missing: String(!has) } });
      bar.style.height = `${!has ? 0 : mm > 0 ? Math.max(8, pct) : 4}%`;
      return createEl('div', { className: 'hourly-item', role: 'listitem' }, [
        createEl('span', { className: 'hourly-mm' }, [has ? mm.toFixed(1) : MISSING_VALUE]),
        createEl('div', { className: 'hourly-bar-wrap' }, [bar]),
        createEl('span', { className: 'hourly-prob' }, [Number.isInteger(h.prob_pct) ? `${h.prob_pct}%` : MISSING_VALUE]),
        createEl('span', { className: 'hourly-time' }, [String(h.hour ?? '').slice(0, 5)]),
      ]);
    }),
  );

  return createEl('section', { className: 'card mt-4', 'aria-label': 'Evolución horaria 24 horas' }, [
    createEl('div', { className: 'card-header' }, [
      createEl('div', {}, [
        createEl('h2', { className: 't-title-lg' }, ['Curva horaria de precipitación (hoy · 24 h)']),
        createEl('p', { className: 't-body-sm text-muted' }, [
          'Acumulado horario (mm/h) y probabilidad de lluvia en hora local America/Lima (Open-Meteo).',
        ]),
      ]),
    ]),
    strip,
  ]);
}

export function buildTimeline14dCard(v2Prov) {
  const days = Array.isArray(v2Prov?.daily_14d) ? v2Prov.daily_14d : [];
  if (days.length === 0) return null;
  const p90 = v2Prov.climatology?.p90_wet_mm;
  const p95 = v2Prov.climatology?.p95_wet_mm;
  const maxVal = Math.max(Number.isFinite(p95) ? p95 * 1.25 : 0, 10, ...days.map((d) => (Number.isFinite(d.mm) ? d.mm : 0)));

  const refP90 = createEl('div', { className: 'timeline-ref-line', dataset: { ref: 'p90' } }, [
    createEl('span', { className: 'timeline-ref-tag tabular-nums' }, [`P90: ${p90} mm`]),
  ]);
  refP90.style.bottom = `${Math.min(95, (p90 / maxVal) * 100).toFixed(1)}%`;

  const refP95 = createEl('div', { className: 'timeline-ref-line', dataset: { ref: 'p95' } }, [
    createEl('span', { className: 'timeline-ref-tag tabular-nums' }, [`P95: ${p95} mm`]),
  ]);
  refP95.style.bottom = `${Math.min(96, (p95 / maxVal) * 100).toFixed(1)}%`;

  const barCols = days.map((d) => {
    const has = Number.isFinite(d.mm);
    const mm = has ? d.mm : 0;
    const hPct = Math.min(100, (mm / maxVal) * 100);
    const kind = d.is_today ? 'today' : d.is_past ? 'past' : 'forecast';
    const alert = d.level ?? 'sin_datos';
    const bar = createEl('div', {
      className: 'timeline-bar',
      dataset: { kind, alert },
      title: `${d.date}: ${formatPrecipitation(d.mm)} (${d.is_today ? 'Hoy' : d.is_past ? 'Reciente (modelo)' : 'Pronóstico'})`,
    });
    bar.style.height = `${!has ? 0 : mm > 0 ? Math.max(5, hPct) : 2}%`;
    return createEl('div', { className: 'timeline-col' }, [
      createEl('span', { className: 'timeline-val' }, [has ? mm.toFixed(1) : MISSING_VALUE]),
      bar,
    ]);
  });

  const dateLabels = days.map((d) => {
    const short = d.is_today ? 'Hoy' : String(d.date).slice(5);
    return createEl('span', { className: 'timeline-date', dataset: { today: String(Boolean(d.is_today)) } }, [short]);
  });

  return createEl('section', { className: 'card mt-4', 'aria-label': 'Serie real de 14 días' }, [
    createEl('div', { className: 'card-header' }, [
      createEl('div', {}, [
        createEl('h2', { className: 't-title-lg' }, ['Serie temporal real de 14 días (7 pasados + 7 pronóstico)']),
        createEl('p', { className: 't-body-sm text-muted' }, [
          'Datos diarios reales de Open-Meteo sin simulación, contrastados con percentiles ERA5-Land 1991–2020.',
        ]),
      ]),
    ]),
    createEl('div', { className: 'timeline-chart', tabindex: '0', role: 'region', 'aria-label': 'Gráfico de la serie de 14 días' }, [
      createEl('div', { className: 'timeline-bars' }, [...barCols, refP90, refP95]),
      createEl('div', { className: 'timeline-dates' }, dateLabels),
    ]),
    createEl('div', { className: 'timeline-legend' }, [
      createEl('div', { className: 'timeline-legend-items' }, [
        createEl('span', {}, [createEl('span', { className: 'swatch swatch-past' }), '7 días recientes']),
        createEl('span', {}, [createEl('span', { className: 'swatch swatch-today' }), 'Hoy']),
        createEl('span', {}, [createEl('span', { className: 'swatch swatch-forecast' }), 'Pronóstico (6 d)']),
      ]),
      createEl('div', { className: 'timeline-legend-items tabular-nums' }, [
        createEl('strong', {}, [`Pasados 7 d: ${formatPrecipitation(v2Prov.past_7d_mm)}`]),
        createEl('strong', {}, [`Próximos 7 d: ${formatPrecipitation(v2Prov.next_7d_mm)}`]),
      ]),
    ]),
  ]);
}

export function buildMultipointCard(v2Prov) {
  const mp = v2Prov?.multipoint;
  if (!mp || !Array.isArray(mp.stations) || mp.stations.length === 0) return null;

  const roleLabels = {
    capital: 'Capital provincial',
    zona_alta: 'Zona alta / Puna',
    valle: 'Valle / Vertiente',
    selva_vraem: 'Selva / VRAEM',
  };

  return createEl('article', { className: 'card' }, [
    createEl('h2', { className: 't-title-lg' }, ['Muestreo multipunto y gradiente altitudinal']),
    createEl('p', { className: 't-body-sm text-muted mt-3' }, [
      'Tres puntos georreferenciados por provincia para capturar la variabilidad entre sierra alta, valles y selva.',
    ]),
    createEl('div', { className: 'multipoint-stats' }, [
      createEl('div', { className: 'stat-tile' }, [
        createEl('span', { className: 'stat-tile-label' }, ['Mínimo provincial']),
        createEl('span', { className: 'stat-tile-val' }, [formatPrecipitation(mp.min_mm)]),
      ]),
      createEl('div', { className: 'stat-tile' }, [
        createEl('span', { className: 'stat-tile-label' }, ['Promedio (3 pts)']),
        createEl('span', { className: 'stat-tile-val' }, [formatPrecipitation(mp.avg_mm)]),
      ]),
      createEl('div', { className: 'stat-tile' }, [
        createEl('span', { className: 'stat-tile-label' }, ['Máximo provincial']),
        createEl('span', { className: 'stat-tile-val' }, [formatPrecipitation(mp.max_mm)]),
      ]),
    ]),
    createEl(
      'ul',
      { className: 'station-list' },
      mp.stations.map((st) =>
        createEl('li', { className: 'station-row' }, [
          createEl('div', { className: 'station-info' }, [
            createEl('span', { className: 'station-role' }, [roleLabels[st.role] ?? st.role]),
            createEl('strong', {}, [st.label]),
            createEl('span', { className: 't-body-sm text-muted tabular-nums' }, [
              `${Number.isFinite(st.elevation_m) ? `${st.elevation_m} m s. n. m.` : 'Altitud —'} · ${st.lat.toFixed(3)}, ${st.lon.toFixed(3)}`,
            ]),
          ]),
          createEl('strong', { className: 't-title-md tabular-nums' }, [formatPrecipitation(st.today_mm)]),
        ]),
      ),
    ),
  ]);
}

export function buildHydroClimateCard(p, metadata, v2Prov, enso) {
  const snap = metadata?.snapshot ?? null;
  const clim = v2Prov?.climatology;

  const dlItems = [];
  if (v2Prov) {
    dlItems.push(
      createEl('dt', {}, ['Lluvia acumulada previa (72 h)']),
      createEl('dd', { className: 'tabular-nums' }, [
        `${formatPrecipitation(v2Prov.antecedent_72h_mm)}${v2Prov.antecedent_72h_ge_p90 ? ' (≥ P90 diario)' : ''} · dato descriptivo, no indica saturación del suelo ni peligro`,
      ]),
    );
  }
  if (clim) {
    dlItems.push(
      createEl('dt', {}, [`Normal OMM (${clim.period})`]),
      createEl('dd', { className: 'tabular-nums' }, [`Media anual: ${clim.annual_mean_mm} mm`]),
      createEl('dt', {}, ['Percentiles días húmedos (≥ 1 mm)']),
      createEl('dd', { className: 'tabular-nums' }, [`P90: ${clim.p90_wet_mm} mm · P95: ${clim.p95_wet_mm} mm`]),
      createEl('dt', {}, ['Máximo diario ERA5 (1991–2020)']),
      createEl('dd', { className: 'tabular-nums' }, [`${clim.max_1991_2020_mm} mm/día`]),
    );
  }
  if (enso?.available) {
    const sign = enso.anomaly_c > 0 ? '+' : '';
    dlItems.push(
      createEl('dt', {}, ['Índice ENSO oficial (NOAA ONI)']),
      createEl('dd', { className: 'tabular-nums' }, [
        `${enso.phase} (${enso.intensity}, ${sign}${enso.anomaly_c.toFixed(2)} °C · ${enso.season})`,
      ]),
    );
  }
  dlItems.push(
    createEl('dt', {}, ['Fuentes abiertas']),
    createEl('dd', {}, [
      `${snap?.source?.provider ?? 'Open-Meteo'} (CC BY 4.0) · ERA5-Land · NOAA CPC · MINAM/INEI`,
    ]),
  );

  return createEl('article', { className: 'card' }, [
    createEl('h2', { className: 't-title-lg' }, ['Contexto hidrológico, climatología y fuentes oficiales']),
    createEl('dl', { className: 'kv-list mt-3' }, dlItems),
    createEl('p', { className: 't-body-sm text-muted mt-3' }, [
      'SILMA v2.0 integra reanálisis ERA5-Land (1991–2020), muestreo multipunto (33 estaciones), series reales de 14 días y el índice ONI de NOAA. Es una herramienta técnico-científica libre que complementa el monitoreo, pero NO sustituye los avisos oficiales de SENAMHI, INDECI ni CENEPRED.',
    ]),
    createEl('div', { className: 'official-links' }, [
      createEl(
        'a',
        {
          className: 'btn btn-outlined',
          href: 'https://www.senamhi.gob.pe/?p=aviso-meteorologico',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        [buildIcon('open_in_new'), createEl('span', {}, ['SENAMHI Avisos'])],
      ),
      createEl(
        'a',
        {
          className: 'btn btn-outlined',
          href: 'https://www.gob.pe/indeci',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        [buildIcon('open_in_new'), createEl('span', {}, ['INDECI / COEN'])],
      ),
      createEl(
        'a',
        {
          className: 'btn btn-outlined',
          href: 'https://sigrid.cenepred.gob.pe/sigridv3/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        [buildIcon('open_in_new'), createEl('span', {}, ['SIGRID CENEPRED'])],
      ),
    ]),
  ]);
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

// ──────────────────── Clima actual (ADR 0040) ────────────────────

/** Número con unidad; ausente → «—», nunca 0. */
export function formatMeasure(value, unit, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return MISSING_VALUE;
  return `${value.toFixed(decimals)} ${unit}`;
}

const CURRENT_FRESHNESS = Object.freeze({
  vigente: 'Vigente',
  retrasado: 'Actualización retrasada',
  caducado: 'Dato caducado',
});

/**
 * Tarjeta «Ahora en Ayacucho» (o de una provincia si se pasa `provinceId`).
 * Devuelve `null` si no hay dato o la provincia no está: nunca muestra cifras inventadas.
 */
export function buildCurrentWeatherCard(actual, { provinceId = null } = {}) {
  const list = Array.isArray(actual?.provinces) ? actual.provinces : null;
  if (!list) return null;
  const freshness = CURRENT_FRESHNESS[actual.freshness] ?? 'Vigencia desconocida';
  const mins = Number.isInteger(actual.interval_minutes) && actual.interval_minutes > 0 ? actual.interval_minutes : null;
  const rainLabel = mins ? `Lluvia (últimos ${mins} min)` : 'Lluvia reciente';
  const meta = createEl('p', { className: 't-body-sm text-muted tabular-nums' }, [
    `Válido: ${formatLimaDateTime(actual.valid_at)} · ${freshness}`,
  ]);
  const note = createEl('p', { className: 't-body-sm text-muted current-note' }, [
    'Estimación de modelo (Open-Meteo), no medición de estación. Información referencial.',
  ]);

  if (provinceId) {
    const p = list.find((x) => x.id === provinceId);
    if (!p) return null;
    const item = (label, value) => [createEl('dt', {}, [label]), createEl('dd', { className: 'tabular-nums' }, [value])];
    return createEl('section', { className: 'card current-card mt-3', 'aria-labelledby': 'current-title' }, [
      createEl('h2', { className: 't-title-lg', id: 'current-title' }, [`Ahora en ${p.capital ?? p.name}`]),
      meta,
      createEl('dl', { className: 'current-dl' }, [
        ...item(rainLabel, formatMeasure(p.precipitation_mm, 'mm')),
        ...item('Temperatura', formatMeasure(p.temperature_c, '°C')),
        ...item('Humedad relativa', formatMeasure(p.relative_humidity_pct, '%', 0)),
        ...item('Nubosidad', formatMeasure(p.cloud_cover_pct, '%', 0)),
        ...item('Viento', formatMeasure(p.wind_speed_kmh, 'km/h')),
      ]),
      note,
    ]);
  }

  const rows = list.map((p) =>
    createEl('tr', {}, [
      createEl('th', { scope: 'row' }, [
        createEl('a', { href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [p.name]),
      ]),
      createEl('td', { className: 'tabular-nums' }, [formatMeasure(p.precipitation_mm, 'mm')]),
      createEl('td', { className: 'tabular-nums' }, [formatMeasure(p.temperature_c, '°C')]),
      createEl('td', { className: 'tabular-nums' }, [formatMeasure(p.relative_humidity_pct, '%', 0)]),
      createEl('td', { className: 'tabular-nums' }, [formatMeasure(p.wind_speed_kmh, 'km/h')]),
    ]),
  );
  return createEl('section', { className: 'card current-card', 'aria-labelledby': 'current-title' }, [
    createEl('h2', { className: 't-title-lg', id: 'current-title' }, ['Ahora en Ayacucho']),
    meta,
    createEl('div', { className: 'table-wrap mt-3', tabindex: '0', role: 'region', 'aria-label': 'Clima actual por provincia' }, [
      createEl('table', { className: 'data-table' }, [
        createEl('thead', {}, [
          createEl('tr', {}, [
            createEl('th', { scope: 'col' }, ['Provincia']),
            createEl('th', { scope: 'col' }, [rainLabel]),
            createEl('th', { scope: 'col' }, ['Temperatura']),
            createEl('th', { scope: 'col' }, ['Humedad']),
            createEl('th', { scope: 'col' }, ['Viento']),
          ]),
        ]),
        createEl('tbody', {}, rows),
      ]),
    ]),
    note,
  ]);
}
