// Punto de entrada modular de silma-app (HTML5/CSS3/ES Modules + Leaflet).
// Consume exclusivamente la API REST centralizada; nunca consulta Open-Meteo ni recalcula umbrales.

import { REFRESH_CONFIG, resolveApiBaseUrl } from './config.js';
import { createApiClient, scheduleRefresh } from './services/api-client.js';
import { createThemeManager } from './theme/theme.js';
import { createMapController } from './modules/map-controller.js';
import { mountShell } from './components/shell.js';
import {
  buildEmptyState,
  buildIcon,
  buildKpiCards,
  buildKpiSkeletons,
  buildProvinceDrawerContent,
  buildProvincesTable,
  buildStatusChip,
  buildWeatherHero,
} from './components/ui.js';
import { createEl, replaceChildrenSafe } from './utils/dom.js';
import { buildDailyReportCsv } from './utils/csv.js';
import { filterAndSortProvinces, selectForComparison } from './utils/filter.js';
import {
  MISSING_VALUE,
  formatDistanceKm,
  formatForecastDate,
  formatLimaDateTime,
  formatPrecipitation,
  getFreshnessBanner,
  summarizeProvinces,
} from './utils/format.js';

const pageId = document.body.dataset.page || 'inicio';
const themeManager = createThemeManager();
themeManager.apply();

let apiClient;
try {
  apiClient = createApiClient({ baseUrl: resolveApiBaseUrl() });
} catch {
  apiClient = createApiClient({ baseUrl: 'http://localhost:8787' });
}

let activeLoad = null;
const shell = mountShell({
  pageId,
  themeManager,
  onRefresh: () => activeLoad?.({ manual: true }),
});

// Monitoreo de estado offline/online (S09)
window.addEventListener('offline', () => {
  shell.showSnackbar('Sin conexión a internet. Se conservan los últimos datos cargados si existen.');
});
window.addEventListener('online', () => {
  shell.clearSnackbar();
  activeLoad?.({ manual: true });
});

function handleApiFailure(err, retryFn) {
  const detail = err?.requestId ? ` (ID: ${err.requestId})` : '';
  shell.showSnackbar(`No se pudo conectar con la API: ${err?.message ?? 'error de red'}${detail}`, {
    actionLabel: 'Reintentar',
    onAction: retryFn,
  });
}

// ──────────────────── S01: Inicio / Dashboard ────────────────────
function initInicio() {
  const heroHost = document.getElementById('weather-hero-host');
  const kpiGrid = document.getElementById('kpi-grid');
  const rankingList = document.getElementById('ranking-list');
  const mapEl = document.getElementById('dashboard-map');
  const mapFallback = document.getElementById('dashboard-map-fallback');

  let mapCtrl = null;
  if (globalThis.L && mapEl) {
    mapCtrl = createMapController({
      leaflet: globalThis.L,
      container: mapEl,
      onSelectProvince: (p) => {
        window.location.href = `provincias.html?id=${encodeURIComponent(p.id)}`;
      },
      onTileError: () => {
        if (mapFallback) {
          mapFallback.hidden = false;
          replaceChildrenSafe(mapFallback, [
            buildIcon('wifi_off'),
            createEl('p', { className: 't-body-md' }, [
              'No se pudieron cargar las teselas del mapa base. Puedes consultar las 11 provincias en la vista tabular.',
            ]),
            createEl('a', { className: 'btn btn-tonal', href: 'provincias.html' }, ['Ver tabla provincial']),
          ]);
        }
      },
    });
  }

  replaceChildrenSafe(kpiGrid, buildKpiSkeletons());

  async function load() {
    try {
      const geo = await apiClient.getMapa();
      shell.clearSnackbar();
      shell.updateTimestamp(geo.metadata);
      shell.renderFreshness(geo.metadata);

      const provinces = geo.features.map((f) => f.properties);
      const summary = summarizeProvinces(provinces, geo.metadata);
      if (heroHost) replaceChildrenSafe(heroHost, [buildWeatherHero(summary, geo.metadata)]);
      replaceChildrenSafe(kpiGrid, buildKpiCards(summary, geo.metadata));

      mapCtrl?.update(geo);

      const ranked = filterAndSortProvinces(provinces, { sortBy: 'precipitation_desc' });
      const rows = ranked.map((p) =>
        createEl('li', {}, [
          createEl('a', { className: 'ranking-row', href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [
            createEl('span', { className: 'ranking-name' }, [
              createEl('strong', { className: 't-title-md' }, [p.name]),
              createEl('span', { className: 't-body-sm text-muted' }, [p.capital ?? 'Capital por validar']),
            ]),
            createEl('span', { className: 'ranking-metric' }, [
              createEl('span', { className: 't-title-md tabular-nums' }, [
                formatPrecipitation(p.precipitation_mm, p.unit),
              ]),
              buildStatusChip(p.level, p.level_label),
            ]),
          ]),
        ]),
      );
      replaceChildrenSafe(rankingList, rows);
    } catch (err) {
      handleApiFailure(err, load);
    }
  }

  activeLoad = load;
  load();
  scheduleRefresh(load, REFRESH_CONFIG);
}

// ──────────────────── S02: Mapa interactivo ────────────────────
function initMapa() {
  const mapEl = document.getElementById('interactive-map');
  const detailPanel = document.getElementById('map-detail-panel');
  const filterGroup = document.getElementById('map-level-filters');
  const searchInput = document.getElementById('map-search-input');
  const toggleBtn = document.getElementById('toggle-map-table');
  const workspace = document.getElementById('map-workspace');
  const tableSection = document.getElementById('map-table-section');
  const tableWrap = document.getElementById('map-table-wrap');
  const tileWarning = document.getElementById('map-tile-warning');

  const selectedLevels = new Set();
  let lastGeo = null;
  let tableMode = false;

  const copyCoords = async (coords, name) => {
    try {
      await navigator.clipboard?.writeText?.(coords);
      shell.showSnackbar(`Coordenadas de ${name} copiadas: ${coords}`);
    } catch {
      shell.showSnackbar(`Coordenadas de ${name}: ${coords}`);
    }
  };

  const mapCtrl =
    globalThis.L && mapEl
      ? createMapController({
          leaflet: globalThis.L,
          container: mapEl,
          onSelectProvince: (p) => {
            replaceChildrenSafe(detailPanel, buildProvinceDrawerContent(p, lastGeo?.metadata, { onCopyCoords: copyCoords }));
          },
          onTileError: () => {
            if (tileWarning) {
              tileWarning.hidden = false;
              replaceChildrenSafe(tileWarning, [
                buildIcon('warning'),
                createEl('div', { className: 'banner-body' }, [
                  'Error al cargar el mapa base de OpenStreetMap. Usa el botón «Ver como tabla» como alternativa accesible.',
                ]),
              ]);
            }
          },
        })
      : null;

  function applyFilters() {
    if (!lastGeo) return;
    const allProvinces = lastGeo.features.map((f) => f.properties);
    const filtered = filterAndSortProvinces(allProvinces, {
      query: searchInput?.value ?? '',
      levels: selectedLevels,
      sortBy: 'name',
    });
    const allowedIds = new Set(filtered.map((p) => p.id));
    const filteredGeo = {
      ...lastGeo,
      features: lastGeo.features.filter((f) => allowedIds.has(f.properties.id)),
    };
    mapCtrl?.update(filteredGeo);
    replaceChildrenSafe(tableWrap, [buildProvincesTable(filtered, lastGeo.metadata)]);
  }

  filterGroup?.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = btn.dataset.level;
      if (selectedLevels.has(lvl)) {
        selectedLevels.delete(lvl);
        btn.setAttribute('aria-pressed', 'false');
      } else {
        selectedLevels.add(lvl);
        btn.setAttribute('aria-pressed', 'true');
      }
      applyFilters();
    });
  });

  searchInput?.addEventListener('input', applyFilters);

  toggleBtn?.addEventListener('click', () => {
    tableMode = !tableMode;
    toggleBtn.setAttribute('aria-pressed', String(tableMode));
    workspace.hidden = tableMode;
    tableSection.hidden = !tableMode;
  });

  async function load() {
    try {
      lastGeo = await apiClient.getMapa();
      shell.clearSnackbar();
      shell.updateTimestamp(lastGeo.metadata);
      shell.renderFreshness(lastGeo.metadata);
      applyFilters();
      const first = lastGeo.features[0]?.properties;
      if (first) replaceChildrenSafe(detailPanel, buildProvinceDrawerContent(first, lastGeo.metadata, { onCopyCoords: copyCoords }));
    } catch (err) {
      handleApiFailure(err, load);
    }
  }

  activeLoad = load;
  load();
  scheduleRefresh(load, REFRESH_CONFIG);
}

// ──────────────────── S03 + S04: Provincias y Detalle ────────────────────
function initProvincias() {
  const params = new URLSearchParams(window.location.search);
  const detailId = params.get('id');
  const initialQuery = params.get('q') ?? '';

  const catalogView = document.getElementById('catalog-view');
  const detailView = document.getElementById('detail-view');

  if (detailId) {
    catalogView.remove();
    detailView.hidden = false;
    initDetalleProvincia(detailId);
    return;
  }

  const gridEl = document.getElementById('provinces-grid');
  const tableWrap = document.getElementById('provinces-table-wrap');
  const searchInput = document.getElementById('catalog-search');
  const sortSelect = document.getElementById('catalog-sort');
  const filtersGroup = document.getElementById('catalog-filters');
  const btnCards = document.getElementById('view-cards-btn');
  const btnTable = document.getElementById('view-table-btn');

  if (searchInput && initialQuery) searchInput.value = initialQuery;
  const selectedLevels = new Set();
  let viewMode = 'cards';
  let lastData = null;

  function render() {
    if (!lastData) return;
    const list = filterAndSortProvinces(lastData.provinces, {
      query: searchInput?.value ?? '',
      levels: selectedLevels,
      sortBy: sortSelect?.value ?? 'name',
    });

    if (list.length === 0) {
      gridEl.hidden = false;
      tableWrap.hidden = true;
      replaceChildrenSafe(gridEl, [
        buildEmptyState({
          iconName: 'search_off',
          title: 'Sin provincias coincidentes',
          message: 'Ajusta el texto de búsqueda o limpia los filtros de estado.',
        }),
      ]);
      return;
    }

    if (viewMode === 'table') {
      gridEl.hidden = true;
      tableWrap.hidden = false;
      replaceChildrenSafe(tableWrap, [buildProvincesTable(list, lastData.metadata)]);
      return;
    }

    gridEl.hidden = false;
    tableWrap.hidden = true;
    const cards = list.map((p) =>
      createEl('article', { className: 'card card-interactive province-card' }, [
        createEl('div', { className: 'card-header' }, [
          createEl('div', {}, [
            createEl('h2', { className: 't-title-lg' }, [p.name]),
            createEl('p', { className: 't-body-sm text-muted' }, [`Capital: ${p.capital ?? 'Por validar'}`]),
          ]),
          buildStatusChip(p.level, p.level_label),
        ]),
        createEl('div', { className: 'province-card-value tabular-nums' }, [
          formatPrecipitation(p.precipitation_mm, p.unit),
        ]),
        createEl('p', { className: 't-body-sm text-muted' }, ['Acumulado diario pronosticado (24 h)']),
        createEl('a', { className: 'btn btn-tonal', href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [
          buildIcon('arrow_forward'),
          createEl('span', {}, ['Ver detalle']),
        ]),
      ]),
    );
    replaceChildrenSafe(gridEl, cards);
  }

  filtersGroup?.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = btn.dataset.level;
      if (selectedLevels.has(lvl)) {
        selectedLevels.delete(lvl);
        btn.setAttribute('aria-pressed', 'false');
      } else {
        selectedLevels.add(lvl);
        btn.setAttribute('aria-pressed', 'true');
      }
      render();
    });
  });

  searchInput?.addEventListener('input', render);
  sortSelect?.addEventListener('change', render);
  btnCards?.addEventListener('click', () => {
    viewMode = 'cards';
    btnCards.setAttribute('aria-pressed', 'true');
    btnTable.setAttribute('aria-pressed', 'false');
    render();
  });
  btnTable?.addEventListener('click', () => {
    viewMode = 'table';
    btnCards.setAttribute('aria-pressed', 'false');
    btnTable.setAttribute('aria-pressed', 'true');
    render();
  });

  async function load() {
    try {
      lastData = await apiClient.getProvincias();
      shell.clearSnackbar();
      shell.updateTimestamp(lastData.metadata);
      shell.renderFreshness(lastData.metadata);
      render();
    } catch (err) {
      handleApiFailure(err, load);
    }
  }

  activeLoad = load;
  load();
  scheduleRefresh(load, REFRESH_CONFIG);
}

function initDetalleProvincia(id) {
  const crumb = document.getElementById('detail-breadcrumb-name');
  const content = document.getElementById('detail-content');
  let miniMapCtrl = null;

  async function load() {
    try {
      const res = await apiClient.getProvincia(id);
      const p = res.province;
      const meta = res.metadata;
      const snap = meta.snapshot;
      shell.clearSnackbar();
      shell.updateTimestamp(meta);
      shell.renderFreshness(meta);
      if (crumb) crumb.textContent = p.name;
      document.title = `SILMA — ${p.name} | Detalle provincial`;

      const pct = Number.isFinite(p.precipitation_mm) ? Math.min(100, (p.precipitation_mm / 25) * 100) : null;
      const meterNodes = [
        createEl('div', { className: 'threshold-seg-normal' }),
        createEl('div', { className: 'threshold-seg-vigilancia' }),
        createEl('div', { className: 'threshold-seg-alto' }),
      ];
      if (pct !== null) {
        const marker = createEl('div', { className: 'threshold-marker', title: `${p.precipitation_mm} mm` });
        marker.style.left = `${pct}%`;
        meterNodes.push(marker);
      }

      const miniMapEl = createEl('div', { className: 'mini-map', id: 'province-mini-map' });

      const hero = createEl('section', { className: 'card detail-hero mt-3' }, [
        createEl('div', {}, [
          createEl('h1', { className: 't-headline-lg' }, [p.name]),
          createEl('p', { className: 't-body-md text-muted' }, [
            `Capital: ${p.capital ?? 'Por validar'} · UBIGEO: ${p.ubigeo ?? 'Por validar'}`,
          ]),
        ]),
        createEl('div', { className: 'ranking-metric' }, [
          createEl('span', { className: 't-display tabular-nums' }, [formatPrecipitation(p.precipitation_mm, p.unit)]),
          buildStatusChip(p.level, p.level_label),
        ]),
      ]);

      const forecastCard = createEl('article', { className: 'card' }, [
        createEl('h2', { className: 't-title-lg' }, ['Pronóstico diario']),
        createEl('dl', { className: 'kv-list mt-3' }, [
          createEl('dt', {}, ['Valor']),
          createEl('dd', { className: 'tabular-nums' }, [formatPrecipitation(p.precipitation_mm, p.unit)]),
          createEl('dt', {}, ['Tipo de dato']),
          createEl('dd', {}, ['Pronóstico numérico (no observación)']),
          createEl('dt', {}, ['Periodo']),
          createEl('dd', {}, ['Acumulado diario (24 h)']),
          createEl('dt', {}, ['Fecha de pronóstico']),
          createEl('dd', { className: 'tabular-nums' }, [formatForecastDate(snap?.forecast_date)]),
          createEl('dt', {}, ['Generación']),
          createEl('dd', { className: 'tabular-nums' }, [formatLimaDateTime(snap?.generated_at)]),
          createEl('dt', {}, ['Vigencia']),
          createEl('dd', {}, [getFreshnessBanner(meta).label]),
        ]),
      ]);

      const thresholdCard = createEl('article', { className: 'card' }, [
        createEl('h2', { className: 't-title-lg' }, ['Umbrales aplicados (demostración v0.1)']),
        createEl('p', { className: 't-body-sm text-muted mt-3' }, [
          `Normal < ${p.thresholds?.yellow_mm ?? 7.5} mm · Vigilancia ≥ ${p.thresholds?.yellow_mm ?? 7.5} mm · Umbral alto ≥ ${p.thresholds?.red_mm ?? 15} mm (no atribuidos a SENAMHI).`,
        ]),
        createEl('div', { className: 'threshold-meter', role: 'img', 'aria-label': 'Barra de umbrales de 0 a 25 mm' }, meterNodes),
        createEl('div', { className: 'threshold-scale tabular-nums' }, [
          createEl('span', {}, ['0 mm']),
          createEl('span', {}, ['7.5 mm']),
          createEl('span', {}, ['15 mm']),
          createEl('span', {}, ['25+ mm']),
        ]),
      ]);

      const locationCard = createEl('article', { className: 'card' }, [
        createEl('h2', { className: 't-title-lg' }, ['Ubicación y celda del modelo']),
        createEl('p', { className: 't-body-sm text-muted mt-3 tabular-nums' }, [
          `Punto representativo: ${p.point.lat.toFixed(4)}, ${p.point.lon.toFixed(4)} · Distancia a celda Open-Meteo: ${p.grid ? formatDistanceKm(p.grid.distance_km) : MISSING_VALUE}`,
        ]),
        createEl('div', { className: 'mt-3' }, [miniMapEl]),
      ]);

      const limitsCard = createEl('article', { className: 'card' }, [
        createEl('h2', { className: 't-title-lg' }, ['Fuente y limitaciones']),
        createEl('ul', { className: 't-body-md' }, [
          createEl('li', {}, [`Fuente: ${snap?.source?.provider ?? 'Open-Meteo'} (${snap?.source?.license ?? 'CC BY 4.0'}).`]),
          createEl('li', {}, ['Carácter referencial: no es alerta temprana oficial ni sustituye a SENAMHI, INDECI o CENEPRED.']),
          createEl('li', {}, ['Un único punto y su celda de grilla no representan toda la provincia andina.']),
          createEl('li', {}, ['No se muestran gráficos históricos simulados en el MVP.']),
        ]),
      ]);

      replaceChildrenSafe(content, [
        hero,
        createEl('div', { className: 'detail-grid mt-4' }, [forecastCard, thresholdCard, locationCard, limitsCard]),
      ]);

      if (globalThis.L) {
        miniMapCtrl?.destroy();
        const L = globalThis.L;
        const mini = L.map(miniMapEl, { center: [p.point.lat, p.point.lon], zoom: 11 });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 15,
        }).addTo(mini);
        L.circleMarker([p.point.lat, p.point.lon], {
          radius: 9,
          fillColor: '#1A73E8',
          color: '#FFFFFF',
          weight: 2.5,
          fillOpacity: 1,
        })
          .bindTooltip(`${p.name} (${p.capital ?? 'capital'})`, { direction: 'top' })
          .addTo(mini);
        if (p.grid && Number.isFinite(p.grid.lat) && Number.isFinite(p.grid.lon)) {
          L.circleMarker([p.grid.lat, p.grid.lon], {
            radius: 7,
            fillColor: '#5F6368',
            color: '#FFFFFF',
            weight: 2,
            fillOpacity: 0.9,
          })
            .bindTooltip(`Celda Open-Meteo (${formatDistanceKm(p.grid.distance_km)})`, { direction: 'top' })
            .addTo(mini);
          L.polyline(
            [
              [p.point.lat, p.point.lon],
              [p.grid.lat, p.grid.lon],
            ],
            { color: '#1A73E8', weight: 2, dashArray: '6 6', opacity: 0.8 },
          ).addTo(mini);
        }
        miniMapCtrl = { destroy: () => mini.remove() };
      }
    } catch (err) {
      replaceChildrenSafe(content, [
        buildEmptyState({
          iconName: 'error_outline',
          title: 'Provincia no disponible',
          message: err?.message ?? 'No se pudo cargar el detalle solicitado.',
          actionHref: 'provincias.html',
          actionLabel: 'Volver al catálogo',
        }),
      ]);
    }
  }

  activeLoad = load;
  load();
}

// ──────────────────── S05: Vigilancia referencial ────────────────────
function initAlertas() {
  const container = document.getElementById('alerts-container');

  async function load() {
    try {
      const data = await apiClient.getAlertas();
      shell.clearSnackbar();
      shell.updateTimestamp(data.metadata);
      shell.renderFreshness(data.metadata);

      const alerts = data.alerts ?? [];
      if (alerts.length === 0) {
        replaceChildrenSafe(container, [
          buildEmptyState({
            iconName: 'check_circle',
            title: 'Ninguna provincia supera los umbrales de demostración',
            message:
              'En el pronóstico vigente no hay provincias en nivel de Vigilancia (≥ 7.5 mm) ni Umbral alto (≥ 15 mm).',
            actionHref: 'mapa.html',
            actionLabel: 'Explorar el mapa',
          }),
        ]);
        return;
      }

      const high = alerts.filter((a) => a.level === 'umbral_alto');
      const watch = alerts.filter((a) => a.level === 'vigilancia');
      const sections = [];

      const renderGroup = (title, items) => {
        if (items.length === 0) return;
        const cards = items.map((p) =>
          createEl('article', { className: 'card province-card' }, [
            createEl('div', { className: 'card-header' }, [
              createEl('h3', { className: 't-title-lg' }, [p.name]),
              buildStatusChip(p.level, p.level_label),
            ]),
            createEl('div', { className: 'province-card-value tabular-nums' }, [
              formatPrecipitation(p.precipitation_mm, p.unit),
            ]),
            createEl('p', { className: 't-body-sm text-muted' }, [
              `Umbral superado: ≥ ${p.level === 'umbral_alto' ? p.thresholds.red_mm : p.thresholds.yellow_mm} mm · Vigencia: ${getFreshnessBanner(data.metadata).label}`,
            ]),
            createEl('a', { className: 'btn btn-outlined', href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [
              'Ver detalle provincial',
            ]),
          ]),
        );
        sections.push(
          createEl('section', {}, [
            createEl('h2', { className: 't-headline-md' }, [`${title} (${items.length})`]),
            createEl('div', { className: 'alert-cards-grid mt-3' }, cards),
          ]),
        );
      };

      renderGroup('Umbral alto (referencial)', high);
      renderGroup('Vigilancia (referencial)', watch);
      replaceChildrenSafe(container, sections);
    } catch (err) {
      handleApiFailure(err, load);
    }
  }

  activeLoad = load;
  load();
  scheduleRefresh(load, REFRESH_CONFIG);
}

// ──────────────────── S06: Reportes diarios y CSV ────────────────────
function initReportes() {
  const kpiGrid = document.getElementById('report-kpi-grid');
  const chartEl = document.getElementById('report-bar-chart');
  const pickerEl = document.getElementById('compare-picker');
  const statusEl = document.getElementById('compare-status');
  const compareWrap = document.getElementById('compare-table-wrap');
  const btnPrint = document.getElementById('btn-print-report');
  const btnCsv = document.getElementById('btn-download-csv');

  const selectedIds = new Set(['huamanga', 'huanta', 'lucanas']);
  let lastData = null;

  btnPrint?.addEventListener('click', () => window.print());
  btnCsv?.addEventListener('click', () => {
    if (!lastData) return;
    const csv = buildDailyReportCsv(lastData.provinces, lastData.metadata);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = createEl('a', {
      href: url,
      download: `silma-reporte-${lastData.metadata?.snapshot?.forecast_date ?? 'diario'}.csv`,
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  function renderComparison() {
    if (!lastData) return;
    const cmp = selectForComparison(lastData.provinces, [...selectedIds]);
    if (!cmp.valid) {
      statusEl.textContent = 'Selecciona entre 2 y 11 provincias para activar la tabla de comparación.';
      replaceChildrenSafe(compareWrap, []);
      return;
    }
    statusEl.textContent = `Comparando ${cmp.count} provincias del pronóstico diario vigente.`;
    replaceChildrenSafe(compareWrap, [buildProvincesTable(cmp.items, lastData.metadata)]);
  }

  async function load() {
    try {
      lastData = await apiClient.getProvincias();
      shell.clearSnackbar();
      shell.updateTimestamp(lastData.metadata);
      shell.renderFreshness(lastData.metadata);

      const summary = summarizeProvinces(lastData.provinces, lastData.metadata);
      replaceChildrenSafe(kpiGrid, buildKpiCards(summary, lastData.metadata));

      const sorted = filterAndSortProvinces(lastData.provinces, { sortBy: 'precipitation_desc' });
      const maxVal = Math.max(25, ...sorted.map((p) => (Number.isFinite(p.precipitation_mm) ? p.precipitation_mm : 0)));

      const bars = sorted.map((p) => {
        const pct = Number.isFinite(p.precipitation_mm) ? (p.precipitation_mm / maxVal) * 100 : 0;
        const fill = createEl('div', { className: 'bar-fill', dataset: { level: p.level } });
        fill.style.width = `${pct.toFixed(1)}%`;

        const ref75 = createEl('span', { className: 'bar-ref-line', title: 'Umbral Vigilancia 7.5 mm' });
        ref75.style.left = `${((7.5 / maxVal) * 100).toFixed(1)}%`;
        const ref15 = createEl('span', { className: 'bar-ref-line', title: 'Umbral Alto 15 mm' });
        ref15.style.left = `${((15 / maxVal) * 100).toFixed(1)}%`;

        return createEl('div', { className: 'bar-row' }, [
          createEl('a', { href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [p.name]),
          createEl('div', { className: 'bar-track' }, [fill, ref75, ref15]),
          createEl('span', { className: 'tabular-nums' }, [formatPrecipitation(p.precipitation_mm, p.unit)]),
        ]);
      });
      replaceChildrenSafe(chartEl, bars);

      const chips = lastData.provinces.map((p) => {
        const active = selectedIds.has(p.id);
        const chip = createEl(
          'button',
          { type: 'button', className: 'filter-chip', 'aria-pressed': String(active) },
          [p.name],
        );
        chip.addEventListener('click', () => {
          if (selectedIds.has(p.id)) {
            selectedIds.delete(p.id);
            chip.setAttribute('aria-pressed', 'false');
          } else {
            selectedIds.add(p.id);
            chip.setAttribute('aria-pressed', 'true');
          }
          renderComparison();
        });
        return chip;
      });
      replaceChildrenSafe(pickerEl, chips);
      renderComparison();
    } catch (err) {
      handleApiFailure(err, load);
    }
  }

  activeLoad = load;
  load();
}

// ──────────────────── S07 / S08: Transparencia y Acerca ────────────────────
function initInfoPage() {
  async function load() {
    try {
      const tr = await apiClient.getTransparencia();
      shell.updateTimestamp({ served_at: tr?.served_at ?? new Date().toISOString() });
      const liveMeta = document.getElementById('transparency-live-meta');
      if (liveMeta && tr?.service) {
        liveMeta.textContent = `Servicio activo: ${tr.service} v${tr.service_version ?? '0.1.0'} · API ${tr.api_version ?? 'v1'}`;
      }
      const healthEl = document.getElementById('system-health-status');
      if (healthEl) {
        healthEl.textContent = `Estado de la API: operativa (${tr?.service ?? 'SILMA'} v${tr?.service_version ?? '0.1.0'}).`;
      }
    } catch {
      const healthEl = document.getElementById('system-health-status');
      if (healthEl) healthEl.textContent = 'Estado de la API: sin conexión en este momento.';
    }
  }
  activeLoad = load;
  load();
}

const controllers = {
  inicio: initInicio,
  mapa: initMapa,
  provincias: initProvincias,
  alertas: initAlertas,
  reportes: initReportes,
  transparencia: initInfoPage,
  acerca: initInfoPage,
  404: () => shell.updateTimestamp(null),
};

(controllers[pageId] ?? controllers.inicio)();
