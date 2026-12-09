// Configuración centralizada de silma-app (ES Module puro).
// No contiene secretos ni llama directamente a Open-Meteo.

export const DEFAULT_API_BASE_URL = 'http://localhost:8787';
export const STAGING_API_BASE_URL = 'https://silma-api-staging.recetario-ayacuchano.workers.dev';

export const AYACUCHO_MAP = Object.freeze({
  center: Object.freeze([-13.95, -74.15]),
  zoom: 8,
  minZoom: 6,
  maxZoom: 15,
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  tileAttribution: '© OpenStreetMap contributors',
});

export const REFRESH_CONFIG = Object.freeze({
  intervalMs: 30 * 60_000,
  hiddenFactor: 4,
  maxBackoffMs: 2 * 60 * 60_000,
});

// Icono + etiqueta textual obligatorios (WCAG 2.2 AA: nunca solo color).
// Colores alineados con design/design-system/tokens.json (provisionales hasta 09.3).
export const LEVEL_META = Object.freeze({
  normal: Object.freeze({
    label: 'Normal',
    icon: 'check_circle',
    fill: '#34A853',
    stroke: '#137333',
    severity: 1,
  }),
  vigilancia: Object.freeze({
    label: 'Vigilancia (referencial)',
    icon: 'warning',
    fill: '#FBBC04',
    stroke: '#7A5900',
    severity: 2,
  }),
  umbral_alto: Object.freeze({
    label: 'Umbral alto (referencial)',
    icon: 'error',
    fill: '#EA4335',
    stroke: '#B3261E',
    severity: 3,
  }),
  sin_datos: Object.freeze({
    label: 'Sin datos',
    icon: 'help',
    fill: '#9AA0A6',
    stroke: '#5F6368',
    severity: 0,
  }),
});

export const FRESHNESS_META = Object.freeze({
  vigente: Object.freeze({
    label: 'Vigente',
    icon: 'verified',
    tone: 'neutral',
  }),
  retrasado: Object.freeze({
    label: 'Actualización retrasada',
    icon: 'schedule',
    tone: 'warning',
  }),
  caducado: Object.freeze({
    label: 'Datos caducados',
    icon: 'history_toggle_off',
    tone: 'muted',
  }),
  sin_datos: Object.freeze({
    label: 'Sin datos',
    icon: 'cloud_off',
    tone: 'muted',
  }),
});

/**
 * Resuelve la URL base de la API validando esquema http(s).
 * Acepta inyección vía meta tag `<meta name="silma-api-base" content="...">` o configuración explícita.
 */
export function resolveApiBaseUrl({ explicit, doc = globalThis.document, loc = globalThis.location } = {}) {
  const metaContent = doc?.querySelector?.('meta[name="silma-api-base"]')?.getAttribute?.('content');
  const host = loc?.hostname ?? '';
  const isPagesHost = host.endsWith('.pages.dev');
  const originFallback = isPagesHost
    ? STAGING_API_BASE_URL
    : loc?.origin && /^https?:\/\//i.test(loc.origin)
      ? loc.origin
      : DEFAULT_API_BASE_URL;
  const candidate = (explicit || metaContent || originFallback).trim();
  if (!/^https?:\/\/[^/\s]+/i.test(candidate) || candidate.includes('REEMPLAZAR_')) {
    throw new Error('URL base de API no configurada o inválida');
  }
  return candidate.replace(/\/+$/, '');
}
