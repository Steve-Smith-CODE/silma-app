// Búsqueda, filtrado, ordenamiento y comparación de provincias (S01, S02, S03, S06).

import { LEVEL_META } from '../config.js';

export function normalizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Filtra y ordena provincias sin mutar el arreglo original.
 * sortBy: 'name' | 'precipitation_desc' | 'severity_desc'
 */
export function filterAndSortProvinces(
  provinces,
  { query = '', levels = null, sortBy = 'name' } = {},
) {
  const q = normalizeText(query);
  const allowedLevels =
    levels && levels.size > 0
      ? levels
      : Array.isArray(levels) && levels.length > 0
        ? new Set(levels)
        : null;

  const filtered = (Array.isArray(provinces) ? provinces : []).filter((p) => {
    if (allowedLevels && !allowedLevels.has(p.level)) return false;
    if (!q) return true;
    return (
      normalizeText(p.name).includes(q) ||
      normalizeText(p.id).includes(q) ||
      normalizeText(p.capital ?? '').includes(q)
    );
  });

  const copy = [...filtered];
  copy.sort((a, b) => {
    if (sortBy === 'precipitation_desc') {
      const av = Number.isFinite(a.precipitation_mm) ? a.precipitation_mm : -1;
      const bv = Number.isFinite(b.precipitation_mm) ? b.precipitation_mm : -1;
      if (bv !== av) return bv - av;
    } else if (sortBy === 'severity_desc') {
      const as = LEVEL_META[a.level]?.severity ?? 0;
      const bs = LEVEL_META[b.level]?.severity ?? 0;
      if (bs !== as) return bs - as;
      const av = Number.isFinite(a.precipitation_mm) ? a.precipitation_mm : -1;
      const bv = Number.isFinite(b.precipitation_mm) ? b.precipitation_mm : -1;
      if (bv !== av) return bv - av;
    }
    return a.name.localeCompare(b.name, 'es');
  });
  return copy;
}

/**
 * Valida y extrae selección de comparación diaria (S06: entre 2 y 11 provincias únicas).
 */
export function selectForComparison(provinces, selectedIds) {
  const uniqueIds = [...new Set(Array.isArray(selectedIds) ? selectedIds : [])];
  const byId = new Map((Array.isArray(provinces) ? provinces : []).map((p) => [p.id, p]));
  const items = uniqueIds.map((id) => byId.get(id)).filter(Boolean);
  return {
    valid: items.length >= 2 && items.length <= 11,
    count: items.length,
    items,
  };
}
