// Shell compartido de SILMA (Top App Bar con autocompletado tipo Google Maps, Navigation Rail, Bottom Nav, Footer, Banners y Snackbar).
// Construido exclusivamente con createEl/textContent (cero innerHTML).

import { PROVINCES_DIRECTORY } from '../config.js';
import { createEl, replaceChildrenSafe } from '../utils/dom.js';
import { normalizeText } from '../utils/filter.js';
import { formatLimaDateTime, getFreshnessBanner } from '../utils/format.js';

export const NAV_ITEMS = Object.freeze([
  { id: 'inicio', href: 'index.html', label: 'Inicio', icon: 'home', mobile: true },
  { id: 'mapa', href: 'mapa.html', label: 'Mapa', icon: 'map', mobile: true },
  { id: 'provincias', href: 'provincias.html', label: 'Provincias', icon: 'location_city', mobile: true },
  { id: 'alertas', href: 'alertas.html', label: 'Vigilancia', icon: 'notifications_active', mobile: true },
  { id: 'reportes', href: 'reportes.html', label: 'Reportes', icon: 'bar_chart', mobile: false },
  { id: 'transparencia', href: 'transparencia.html', label: 'Transparencia', icon: 'verified_user', mobile: true },
  { id: 'acerca', href: 'acerca.html', label: 'Acerca de', icon: 'info', mobile: false },
]);

function icon(name, filled = false) {
  return createEl(
    'span',
    { className: filled ? 'material-symbols-rounded filled' : 'material-symbols-rounded', 'aria-hidden': 'true' },
    [name],
  );
}

export function mountShell({ pageId, themeManager, onRefresh }) {
  const topbar = document.getElementById('top-app-bar');
  const rail = document.getElementById('nav-rail');
  const bottomNav = document.getElementById('bottom-nav');
  const footer = document.getElementById('app-footer');

  if (topbar) {
    const brand = createEl('a', { className: 'brand', href: 'index.html', 'aria-label': 'SILMA Inicio' }, [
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
        'aria-label': 'Cambiar entre tema claro y oscuro',
        'aria-pressed': String(currentTheme === 'dark'),
        title: 'Cambiar tema claro/oscuro',
      },
      [themeIcon],
    );
    themeBtn.addEventListener('click', () => {
      const res = themeManager.toggle();
      const isDark = res.effective === 'dark';
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
    });

    const refreshBtn = createEl(
      'button',
      { type: 'button', className: 'btn btn-outlined', id: 'btn-refresh', 'aria-label': 'Actualizar pronóstico' },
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
      createEl('span', {}, ['Fuente: Open-Meteo (CC BY 4.0) · Pronóstico diario · Umbrales de demostración v0.1']),
      createEl('span', {}, [
        createEl('a', { href: 'transparencia.html' }, ['Transparencia']),
        ' · ',
        createEl('a', { href: 'acerca.html' }, ['Acerca de SILMA']),
        ' · Licencia MIT',
      ]),
    ]);
  }

  return {
    updateTimestamp(metadata) {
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
