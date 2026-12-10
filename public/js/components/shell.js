// Shell compartido de SILMA (Top App Bar con autocompletado tipo Google Maps, Navigation Rail, Bottom Nav, Footer, Banners y Snackbar).
// Construido exclusivamente con createEl/textContent (cero innerHTML).

import { PROVINCES_DIRECTORY, resolveApiBaseUrl } from '../config.js';
import { createEl, replaceChildrenSafe } from '../utils/dom.js';
import { normalizeText } from '../utils/filter.js';
import { formatLimaDateTime, getFreshnessBanner } from '../utils/format.js';

export const NAV_ITEMS = Object.freeze([
  { id: 'inicio', href: 'index.html', label: 'Inicio', icon: 'home', mobile: true },
  { id: 'mapa', href: 'mapa.html', label: 'Mapa', icon: 'map', mobile: true },
  { id: 'provincias', href: 'provincias.html', label: 'Provincias', icon: 'location_city', mobile: true },
  { id: 'alertas', href: 'alertas.html', label: 'Vigilancia', icon: 'notifications_active', mobile: true },
  { id: 'reportes', href: 'reportes.html', label: 'Reportes', icon: 'bar_chart', mobile: true },
]);

function icon(name, filled = false) {
  return createEl(
    'span',
    { className: filled ? 'material-symbols-rounded filled' : 'material-symbols-rounded', 'aria-hidden': 'true' },
    [name],
  );
}

/**
 * Línea «Para desarrolladores»: enlaces a la API REST y dirección del servidor MCP.
 * Se omite si la URL base de la API no es válida (nunca se muestra un enlace roto).
 */
export function buildDevLine(resolve = resolveApiBaseUrl) {
  let base;
  try {
    base = resolve();
  } catch {
    return null;
  }
  const link = (path, label) =>
    createEl('a', { href: `${base}${path}`, target: '_blank', rel: 'noopener noreferrer' }, [label]);
  return createEl('span', { className: 'footer-dev' }, [
    'Para desarrolladores: ',
    link('/api/v1/provincias', 'API REST'),
    ' · ',
    link('/api/v2/analisis', 'Análisis v2'),
    ' · Servidor MCP: ',
    createEl('code', {}, [`${base}/mcp`]),
  ]);
}

export function mountShell({ pageId, themeManager, onRefresh }) {
  const topbar = document.getElementById('top-app-bar');
  const rail = document.getElementById('nav-rail');
  const bottomNav = document.getElementById('bottom-nav');
  const footer = document.getElementById('app-footer');

  // Pantalla de carga inicial estilo Material Design 3 (en Inicio o primer ingreso de sesión)
  const reducedMotion = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  let alreadyLoaded = false;
  try {
    alreadyLoaded = globalThis.sessionStorage?.getItem('silma_loaded') === '1';
  } catch {
    alreadyLoaded = false;
  }

  let splashEl = null;
  let splashMountedAt = 0;
  let splashDismissed = false;

  if (!reducedMotion && (pageId === 'inicio' || !alreadyLoaded) && document.body) {
    splashEl = createEl(
      'div',
      { className: 'silma-splash', id: 'silma-splash', role: 'status', 'aria-live': 'polite' },
      [
        createEl('div', { className: 'splash-card' }, [
          createEl('div', { className: 'splash-logo' }, [icon('water_drop', true)]),
          createEl('div', { className: 'splash-title' }, ['SILMA']),
          createEl('div', { className: 'splash-sub' }, ['Monitoreo de Lluvias de Ayacucho']),
          createEl('div', { className: 'splash-progress', 'aria-hidden': 'true' }, [
            createEl('div', { className: 'splash-progress-bar' }),
          ]),
          createEl('div', { className: 'splash-status' }, ['Cargando pronóstico regional…']),
        ]),
      ],
    );
    document.body.appendChild(splashEl);
    splashMountedAt = Date.now();
    try {
      globalThis.sessionStorage?.setItem('silma_loaded', '1');
    } catch {
      // Ignorar si el navegador bloquea sessionStorage
    }
  }

  function hideLoader() {
    if (!splashEl || splashDismissed) return;
    splashDismissed = true;
    const minVisibleMs = 600;
    const wait = Math.max(0, minVisibleMs - (Date.now() - splashMountedAt));
    setTimeout(() => {
      if (!splashEl) return;
      splashEl.classList.add('is-hiding');
      splashEl.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        splashEl?.remove();
        splashEl = null;
      }, 300);
    }, wait);
  }

  if (splashEl) {
    setTimeout(hideLoader, 3500);
  }

  if (topbar) {
    const brand = createEl('a', { className: 'brand', href: 'index.html', title: 'Ir a Inicio' }, [
      createEl('span', { className: 'brand-mark' }, [icon('water_drop', true)]),
      createEl('span', { className: 'brand-text' }, [
        createEl('span', { className: 'brand-title' }, ['SILMA']),
        createEl('span', { className: 'brand-subtitle' }, ['Lluvias de Ayacucho']),
      ]),
    ]);

    const searchInput = createEl('input', {
      type: 'search',
      id: 'global-search-input',
      placeholder: 'Buscar provincia o capital de Ayacucho…',
      autocomplete: 'off',
      'aria-label': 'Buscar provincia o capital de Ayacucho',
      'aria-autocomplete': 'list',
      'aria-controls': 'global-search-suggestions',
    });

    const suggestionsList = createEl('ul', {
      id: 'global-search-suggestions',
      className: 'search-suggestions',
      role: 'listbox',
      hidden: true,
    });

    const renderSuggestions = (raw) => {
      const q = normalizeText(raw);
      if (!q) {
        suggestionsList.hidden = true;
        replaceChildrenSafe(suggestionsList, []);
        return;
      }
      const matches = PROVINCES_DIRECTORY.filter(
        (p) =>
          normalizeText(p.name).includes(q) ||
          normalizeText(p.capital).includes(q) ||
          p.ubigeo.includes(q),
      ).slice(0, 6);

      if (matches.length === 0) {
        suggestionsList.hidden = true;
        replaceChildrenSafe(suggestionsList, []);
        return;
      }

      const nodes = matches.map((p) =>
        createEl('li', { className: 'search-suggestion-item', role: 'option' }, [
          createEl('a', { href: `provincias.html?id=${encodeURIComponent(p.id)}` }, [
            createEl('span', {}, [
              createEl('strong', {}, [p.name]),
              ` · ${p.capital}`,
            ]),
            createEl('span', { className: 'meta-pill tabular-nums' }, [`UBIGEO ${p.ubigeo}`]),
          ]),
        ]),
      );
      replaceChildrenSafe(suggestionsList, nodes);
      suggestionsList.hidden = false;
    };

    searchInput.addEventListener('input', () => renderSuggestions(searchInput.value));
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        suggestionsList.hidden = true;
      }
    });
    document.addEventListener('click', (e) => {
      if (!searchForm.contains(e.target)) suggestionsList.hidden = true;
    });

    const searchForm = createEl('form', { className: 'topbar-search', role: 'search' }, [
      createEl('div', { className: 'search-field' }, [icon('search'), searchInput]),
      suggestionsList,
    ]);
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (q) window.location.href = `provincias.html?q=${encodeURIComponent(q)}`;
    });

    const stampText = createEl('span', { className: 'updated-stamp tabular-nums', id: 'topbar-updated' }, [
      icon('schedule'),
      createEl('span', { id: 'topbar-updated-label' }, ['Actualizando…']),
    ]);

    const currentTheme = themeManager.resolve();
    const themeIcon = icon(currentTheme === 'dark' ? 'light_mode' : 'dark_mode');
    const themeBtn = createEl(
      'button',
      {
        type: 'button',
        className: 'btn-icon',
        id: 'btn-theme-toggle',
        'aria-pressed': String(currentTheme === 'dark'),
        title: 'Cambiar tema claro/oscuro',
      },
      [themeIcon, createEl('span', { className: 'sr-only' }, ['Tema oscuro'])],
    );
    themeBtn.addEventListener('click', () => {
      const res = themeManager.toggle();
      const isDark = res.effective === 'dark';
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
    });

    const refreshBtn = createEl(
      'button',
      { type: 'button', className: 'btn btn-outlined', id: 'btn-refresh', title: 'Actualizar pronóstico' },
      [icon('refresh'), createEl('span', {}, ['Actualizar'])],
    );
    refreshBtn.addEventListener('click', () => onRefresh?.());

    const actions = createEl('div', { className: 'topbar-actions' }, [stampText, themeBtn, refreshBtn]);
    replaceChildrenSafe(topbar, [brand, searchForm, actions]);
  }

  const buildNavLink = (item) =>
    createEl(
      'a',
      {
        className: 'nav-item',
        href: item.href,
        ...(item.id === pageId ? { 'aria-current': 'page' } : {}),
      },
      [
        createEl('span', { className: 'nav-pill' }, [icon(item.icon, item.id === pageId)]),
        createEl('span', {}, [item.label]),
      ],
    );

  if (rail) {
    replaceChildrenSafe(rail, NAV_ITEMS.map(buildNavLink));
  }

  if (bottomNav) {
    replaceChildrenSafe(
      bottomNav,
      NAV_ITEMS.filter((i) => i.mobile).map(buildNavLink),
    );
  }

  if (footer) {
    replaceChildrenSafe(footer, [
      createEl('span', {}, ['Fuentes: Open-Meteo (CC BY 4.0) · ERA5-Land 1991–2020 · NOAA CPC · MINAM/INEI']),
      createEl('span', {}, ['Mapa © colaboradores de OpenStreetMap · Código bajo licencia MIT']),
      buildDevLine(),
    ].filter(Boolean));
  }

  return {
    hideLoader,
    updateTimestamp(metadata) {
      hideLoader();
      const label = document.getElementById('topbar-updated-label');
      if (!label) return;
      const iso = metadata?.snapshot?.generated_at ?? metadata?.served_at ?? null;
      label.textContent = iso ? `Actualizado: ${formatLimaDateTime(iso)}` : 'Sin datos vigentes';
    },
    renderFreshness(metadata) {
      const host = document.getElementById('freshness-banner');
      if (!host) return;
      const info = getFreshnessBanner(metadata);
      if (!info.showBanner) {
        host.hidden = true;
        replaceChildrenSafe(host, []);
        return;
      }
      const cls =
        info.tone === 'warning'
          ? 'banner banner-warning'
          : info.freshness === 'caducado' || info.freshness === 'sin_datos'
            ? 'banner banner-muted'
            : 'banner banner-info';
      host.className = cls;
      host.setAttribute('role', 'status');
      host.hidden = false;
      replaceChildrenSafe(host, [
        icon(info.icon),
        createEl('div', { className: 'banner-body' }, [
          createEl('strong', {}, [`${info.label}: `]),
          info.warning || 'Consulta los metadatos de vigencia antes de interpretar los valores.',
        ]),
      ]);
    },
    showSnackbar(message, { actionLabel = 'Reintentar', onAction } = {}) {
      hideLoader();
      const region = document.getElementById('snackbar-region');
      if (!region) return;
      const parts = [createEl('span', {}, [message])];
      if (onAction) {
        const btn = createEl('button', { type: 'button' }, [actionLabel]);
        btn.addEventListener('click', () => {
          replaceChildrenSafe(region, []);
          onAction();
        });
        parts.push(btn);
      }
      replaceChildrenSafe(region, [createEl('div', { className: 'snackbar' }, parts)]);
    },
    clearSnackbar() {
      const region = document.getElementById('snackbar-region');
      if (region) replaceChildrenSafe(region, []);
    },
  };
}
