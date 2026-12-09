// Formateo seguro para UI de SILMA.
// Regla invariante: valores ausentes (null/undefined/NaN) se muestran como "—", NUNCA "0".

import { FRESHNESS_META, LEVEL_META } from '../config.js';

export const MISSING_VALUE = '—';
export const LIMA_TZ = 'America/Lima';

export function formatPrecipitation(mm, unit = 'mm') {
  if (mm === null || mm === undefined || !Number.isFinite(mm) || mm < 0) {
    return MISSING_VALUE;
  }
  const rounded = Math.round(mm * 10) / 10;
  return `${rounded.toFixed(1)} ${unit}`;
}

export function formatDistanceKm(km) {
  if (km === null || km === undefined || !Number.isFinite(km) || km < 0) {
    return MISSING_VALUE;
  }
  return `${km.toFixed(2)} km`;
}

export function formatLimaDateTime(isoString) {
  if (!isoString || typeof isoString !== 'string') return MISSING_VALUE;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return MISSING_VALUE;
  const fmt = new Intl.DateTimeFormat('es-PE', {
    timeZone: LIMA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${fmt.format(date)} (hora de Lima)`;
}

export function formatForecastDate(ymd) {
  if (!ymd || typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    return MISSING_VALUE;
  }
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

export function getLevelDisplay(level, apiLabel) {
  const meta = LEVEL_META[level] ?? LEVEL_META.sin_datos;
  return {
    level: LEVEL_META[level] ? level : 'sin_datos',
    label: typeof apiLabel === 'string' && apiLabel.trim() ? apiLabel.trim() : meta.label,
    icon: meta.icon,
    fill: meta.fill,
    stroke: meta.stroke,
  };
}

export function getFreshnessBanner(metadata) {
  const freshness = metadata?.freshness ?? 'sin_datos';
  const meta = FRESHNESS_META[freshness] ?? FRESHNESS_META.sin_datos;
  return {
    freshness,
    label: meta.label,
    icon: meta.icon,
    tone: meta.tone,
    warning: metadata?.warning ?? null,
    showBanner: freshness !== 'vigente' || Boolean(metadata?.warning),
  };
}

/**
 * Calcula indicadores regionales (S01 / S06) sin recalcular umbrales ni inventar ceros.
 */
export function summarizeProvinces(provinces, metadata) {
  const list = Array.isArray(provinces) ? provinces : [];
  const counts = {
    total: list.length,
    normal: 0,
    vigilancia: 0,
    umbral_alto: 0,
    sin_datos: 0,
  };

  let maxProvince = null;
  const isNoData = metadata?.freshness === 'sin_datos';

  for (const p of list) {
    if (p.level in counts) counts[p.level] += 1;
    else counts.sin_datos += 1;

    if (
      !isNoData &&
      metadata?.freshness !== 'caducado' &&
      Number.isFinite(p.precipitation_mm) &&
      (maxProvince === null || p.precipitation_mm > maxProvince.precipitation_mm)
    ) {
      maxProvince = p;
    }
  }

  return {
    counts,
    maxProvince,
    hasUsableData: !isNoData && metadata?.freshness !== 'caducado',
  };
}
