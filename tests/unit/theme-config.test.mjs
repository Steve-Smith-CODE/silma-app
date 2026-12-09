import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveApiBaseUrl } from '../../public/js/config.js';
import { createThemeManager, THEME_STORAGE_KEY } from '../../public/js/theme/theme.js';

test('resolveApiBaseUrl rechaza marcadores REEMPLAZAR_ y esquemas inválidos', () => {
  assert.equal(resolveApiBaseUrl({ explicit: 'https://api.ejemplo.dev/' }), 'https://api.ejemplo.dev');
  assert.throws(() => resolveApiBaseUrl({ explicit: 'REEMPLAZAR_ORIGEN_API' }), /inválida/);
  assert.throws(() => resolveApiBaseUrl({ explicit: 'javascript:alert(1)' }), /inválida/);
});

test('createThemeManager respeta sistema, aplica atributos y alterna claro/oscuro', () => {
  const store = new Map();
  const attrs = new Map();
  const mgr = createThemeManager({
    storage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
    },
    root: { setAttribute: (k, v) => attrs.set(k, v) },
    matchMedia: () => ({ matches: true }),
  });

  const initial = mgr.apply();
  assert.equal(initial.preference, 'system');
  assert.equal(initial.effective, 'dark');
  assert.equal(attrs.get('data-theme'), 'dark');

  const toggled = mgr.toggle();
  assert.equal(toggled.effective, 'light');
  assert.equal(store.get(THEME_STORAGE_KEY), 'light');
  assert.throws(() => mgr.setPreference('neon'), /inválido/);
});
