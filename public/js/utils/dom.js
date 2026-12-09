// Helpers de construcción DOM seguros (sin innerHTML con datos externos, ADR 0012).

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Valida URLs externas (por ejemplo enlaces a Open-Meteo, SENAMHI o INDECI).
 * Rechaza esquemas peligrosos como javascript:, data:, vbscript:.
 */
export function isSafeHttpUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return SAFE_URL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Crea un elemento DOM aplicando solo atributos seguros y contenido textual via textContent.
 */
export function createEl(tag, attrs = {}, children = [], doc = globalThis.document) {
  if (!doc || typeof doc.createElement !== 'function') {
    throw new Error('Documento DOM no disponible');
  }
  const el = doc.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.toLowerCase().startsWith('on')) {
      throw new Error(`Atributo de evento inline prohibido: ${key}`);
    }
    if (key === 'href' || key === 'src') {
      const str = String(value);
      const isRelative = str.startsWith('/') || str.startsWith('./') || str.startsWith('#') || /^[a-z0-9_-]+\.html([?#].*)?$/i.test(str);
      if (!isRelative && !isSafeHttpUrl(str)) {
        throw new Error(`URL bloqueada por política de seguridad: ${key}`);
      }
      el.setAttribute(key, str);
      continue;
    }
    if (key === 'className') {
      el.setAttribute('class', String(value));
      continue;
    }
    if (key === 'dataset' && typeof value === 'object') {
      for (const [dk, dv] of Object.entries(value)) {
        if (dv !== null && dv !== undefined) el.setAttribute(`data-${dk}`, String(dv));
      }
      continue;
    }
    el.setAttribute(key, value === true ? '' : String(value));
  }

  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      el.appendChild(doc.createTextNode(String(child)));
    } else {
      el.appendChild(child);
    }
  }
  return el;
}

/**
 * Reemplaza todos los hijos de un contenedor sin usar innerHTML.
 */
export function replaceChildrenSafe(container, nodes) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
  const list = Array.isArray(nodes) ? nodes : [nodes];
  for (const n of list) {
    if (n !== null && n !== undefined) container.appendChild(n);
  }
}
