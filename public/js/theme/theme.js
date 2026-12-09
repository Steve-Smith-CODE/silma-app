// Gestión de tema claro/oscuro respetando preferencia del sistema (ADR 0031).

export const THEME_STORAGE_KEY = 'silma-theme';
export const VALID_THEMES = Object.freeze(['light', 'dark', 'system']);

export function createThemeManager({
  storage = globalThis.localStorage,
  root = globalThis.document?.documentElement,
  matchMedia = globalThis.matchMedia?.bind(globalThis),
} = {}) {
  function readPreference() {
    try {
      const saved = storage?.getItem?.(THEME_STORAGE_KEY);
      return VALID_THEMES.includes(saved) ? saved : 'system';
    } catch {
      return 'system';
    }
  }

  function systemTheme() {
    try {
      return matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function resolve(pref = readPreference()) {
    return pref === 'system' ? systemTheme() : pref;
  }

  function apply(pref = readPreference()) {
    const safePref = VALID_THEMES.includes(pref) ? pref : 'system';
    const effective = resolve(safePref);
    if (root) {
      root.setAttribute('data-theme', effective);
      root.setAttribute('data-theme-pref', safePref);
    }
    return { preference: safePref, effective };
  }

  function setPreference(pref) {
    if (!VALID_THEMES.includes(pref)) {
      throw new Error(`Tema inválido: ${pref}`);
    }
    try {
      storage?.setItem?.(THEME_STORAGE_KEY, pref);
    } catch {
      // Ignora entornos con almacenamiento bloqueado.
    }
    return apply(pref);
  }

  function toggle() {
    const next = resolve() === 'dark' ? 'light' : 'dark';
    return setPreference(next);
  }

  return { readPreference, resolve, apply, setPreference, toggle };
}
