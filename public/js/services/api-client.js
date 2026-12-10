// Cliente REST centralizado de SILMA.
// - Timeout y cancelación (AbortController), sin solicitudes superpuestas (single-flight).
// - Caché en memoria con ETag (If-None-Match → 304).
// - Validación mínima de la forma de las respuestas antes de entregarlas a la UI.
// - Refresco programado (30 min), más lento con la pestaña oculta y backoff ante errores.
// - Nunca consulta Open-Meteo directamente ni recalcula umbrales: solo consume la API.

export const LEVELS = Object.freeze(['normal', 'vigilancia', 'umbral_alto', 'sin_datos']);
export const FRESHNESS = Object.freeze(['vigente', 'retrasado', 'caducado', 'sin_datos']);

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'network', requestId = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function assert(cond, msg) {
  if (!cond) throw new ApiError(`Respuesta inválida: ${msg}`, { code: 'invalid_response' });
}

function checkMetadata(m) {
  assert(m && typeof m === 'object', 'metadata');
  assert(FRESHNESS.includes(m.freshness), 'freshness');
  assert(typeof m.disclaimer === 'string' && m.disclaimer.length > 0, 'disclaimer');
}

function checkProvince(p) {
  assert(p && ID_RE.test(p.id), 'id de provincia');
  assert(LEVELS.includes(p.level), 'nivel');
  assert(p.precipitation_mm === null || (Number.isFinite(p.precipitation_mm) && p.precipitation_mm >= 0), 'precipitación');
  assert(p.unit === 'mm', 'unidad');
}

export const validators = {
  mapa(b) {
    assert(b && b.type === 'FeatureCollection', 'tipo GeoJSON');
    checkMetadata(b.metadata);
    assert(Array.isArray(b.features) && b.features.length === 11, '11 provincias');
    for (const f of b.features) {
      assert(f.geometry?.type === 'Point' && f.geometry.coordinates?.length === 2, 'geometría');
      checkProvince(f.properties);
    }
    return b;
  },
  provincias(b) {
    checkMetadata(b?.metadata);
    assert(Array.isArray(b.provinces) && b.provinces.length === 11, '11 provincias');
    b.provinces.forEach(checkProvince);
    return b;
  },
  provincia(b) {
    checkMetadata(b?.metadata);
    checkProvince(b.province);
    return b;
  },
  alertas(b) {
    checkMetadata(b?.metadata);
    assert(Array.isArray(b.alerts) && b.alerts.length === b.count, 'alertas');
    b.alerts.forEach(checkProvince);
    return b;
  },
  any(b) {
    assert(b && typeof b === 'object', 'objeto');
    return b;
  },
};

export function createApiClient({
  baseUrl,
  fetchImpl = globalThis.fetch.bind(globalThis),
  timeoutMs = 10_000,
  maxBodyBytes = 512 * 1024,
} = {}) {
  if (!baseUrl || !/^https?:\/\//.test(baseUrl)) throw new Error('baseUrl inválida');
  const base = baseUrl.replace(/\/+$/, '');
  const cache = new Map(); // path -> { etag, data }
  const inflight = new Map(); // path -> Promise

  async function request(path, validate, { signal, timeoutMs: reqTimeoutMs } = {}) {
    if (inflight.has(path)) return inflight.get(path);
    const ctrl = new AbortController();
    const effTimeout = reqTimeoutMs ?? timeoutMs;
    const timer = setTimeout(() => ctrl.abort(new ApiError('Tiempo de espera agotado', { code: 'timeout' })), effTimeout);
    const onAbort = () => ctrl.abort(signal.reason);
    signal?.addEventListener('abort', onAbort, { once: true });

    const p = (async () => {
      const headers = { Accept: 'application/json' };
      const cached = cache.get(path);
      if (cached?.etag) headers['If-None-Match'] = cached.etag;
      let res;
      try {
        res = await fetchImpl(base + path, { headers, signal: ctrl.signal, credentials: 'omit' });
      } catch (e) {
        if (ctrl.signal.aborted) {
          const r = ctrl.signal.reason;
          throw r instanceof ApiError ? r : new ApiError('Solicitud cancelada', { code: 'aborted' });
        }
        throw new ApiError('Sin conexión con la API', { code: 'network' });
      }
      const requestId = res.headers.get('X-Request-Id');
      if (res.status === 304 && cached) return { ...cached.data, _fromCache: true };
      const text = await res.text();
      if (text.length > maxBodyBytes) throw new ApiError('Respuesta demasiado grande', { status: res.status, code: 'too_large', requestId });
      let body;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        throw new ApiError('JSON inválido', { status: res.status, code: 'invalid_json', requestId });
      }
      if (!res.ok) {
        throw new ApiError(body?.error?.message ?? `HTTP ${res.status}`, {
          status: res.status, code: body?.error?.code ?? 'http_error', requestId,
        });
      }
      const data = validate(body);
      const etag = res.headers.get('ETag');
      cache.set(path, { etag, data });
      return data;
    })().finally(() => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      inflight.delete(path);
    });
    inflight.set(path, p);
    return p;
  }

  return {
    getMapa: (o) => request('/api/v1/mapa', validators.mapa, o),
    getProvincias: (o) => request('/api/v1/provincias', validators.provincias, o),
    getProvincia: (id, o) => {
      if (!ID_RE.test(id)) return Promise.reject(new ApiError('ID de provincia inválido', { code: 'invalid_id' }));
      return request(`/api/v1/provincias/${id}`, validators.provincia, o);
    },
    getAlertas: (o) => request('/api/v1/alertas', validators.alertas, o),
    getUmbrales: (o) => request('/api/v1/umbrales', validators.any, o),
    getTransparencia: (o) => request('/transparencia', validators.any, o),
    getActual: (o) => request('/api/v2/actual', validators.any, o),
    getAnalisisV2: (o) => request('/api/v2/analisis', validators.any, { timeoutMs: 20_000, ...o }),
    _cache: cache,
  };
}

/**
 * Programa refrescos sin superposición. Devuelve `stop()`.
 * `visibility()` → 'visible' | 'hidden'. `timers` inyectable para pruebas.
 */
export function scheduleRefresh(task, {
  intervalMs = 30 * 60_000,
  hiddenFactor = 4,
  maxBackoffMs = 2 * 60 * 60_000,
  visibility = () => globalThis.document?.visibilityState ?? 'visible',
  timers = { setTimeout: globalThis.setTimeout.bind(globalThis), clearTimeout: globalThis.clearTimeout.bind(globalThis) },
} = {}) {
  let failures = 0;
  let handle = null;
  let running = false;
  let stopped = false;

  const nextDelay = () => {
    const base = visibility() === 'hidden' ? intervalMs * hiddenFactor : intervalMs;
    return failures === 0 ? base : Math.min(base * 2 ** failures, maxBackoffMs);
  };

  async function tick() {
    if (stopped || running) return;
    running = true;
    try {
      await task();
      failures = 0;
    } catch {
      failures += 1;
    } finally {
      running = false;
      if (!stopped) handle = timers.setTimeout(tick, nextDelay());
    }
  }

  handle = timers.setTimeout(tick, nextDelay());
  return {
    stop() { stopped = true; timers.clearTimeout(handle); },
    get failures() { return failures; },
    nextDelay,
  };
}
