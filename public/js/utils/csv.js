// Exportación CSV diaria segura para S06 (Reportes).
// Protege contra CSV formula injection (=, +, -, @, tab, CR) y conserva metadatos de fuente y vigencia.

import { MISSING_VALUE } from './format.js';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function escapeCsvCell(value, { isNumeric = false } = {}) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (!isNumeric && FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildDailyReportCsv(provinces, metadata) {
  const headers = [
    'id',
    'provincia',
    'capital',
    'precipitacion_mm',
    'unidad',
    'periodo',
    'nivel',
    'etiqueta_nivel',
    'vigencia',
    'fecha_pronostico',
    'generado_utc',
    'fuente',
    'licencia',
    'aviso',
  ];

  const freshness = metadata?.freshness ?? 'sin_datos';
  const snapshot = metadata?.snapshot ?? null;
  const forecastDate = snapshot?.forecast_date ?? MISSING_VALUE;
  const generatedAt = snapshot?.generated_at ?? MISSING_VALUE;
  const provider = snapshot?.source?.provider ?? 'Open-Meteo';
  const license = snapshot?.source?.license ?? 'CC BY 4.0';
  const disclaimer = metadata?.disclaimer ?? 'Información referencial. No es alerta oficial.';

  const lines = [headers.map((h) => escapeCsvCell(h)).join(',')];
  for (const p of Array.isArray(provinces) ? provinces : []) {
    const hasNum = Number.isFinite(p.precipitation_mm);
    const row = [
      escapeCsvCell(p.id),
      escapeCsvCell(p.name),
      escapeCsvCell(p.capital ?? 'Por validar'),
      hasNum ? escapeCsvCell(p.precipitation_mm.toFixed(1), { isNumeric: true }) : escapeCsvCell(MISSING_VALUE),
      escapeCsvCell(p.unit ?? 'mm'),
      escapeCsvCell(p.period ?? 'P1D'),
      escapeCsvCell(p.level),
      escapeCsvCell(p.level_label ?? p.level),
      escapeCsvCell(freshness),
      escapeCsvCell(forecastDate),
      escapeCsvCell(generatedAt),
      escapeCsvCell(provider),
      escapeCsvCell(license),
      escapeCsvCell(disclaimer),
    ];
    lines.push(row.join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}
