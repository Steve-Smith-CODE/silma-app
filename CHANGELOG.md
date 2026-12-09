# Changelog
Formato: Keep a Changelog · SemVer. Sin tags hasta verificación.

## [Unreleased]
### Added
- Estructura inicial, prompt Stitch, tokens provisionales y cliente REST (sesión 2026-12-08).
- Guía paso a paso de Stitch (`GUIA-STITCH.md`), prompts `P00`–`P10` (`PROMPTS.md`), carpetas `exports/S01..S09` y variantes tonales accesibles en `tokens.json`.
- Documentación del sistema de diseño (`design/design-system/{colors,typography,components,accessibility}.md`) con contrastes WCAG verificados ≥ 5.68:1.
- Módulos ES independientes: `config.js`, `utils/{format,dom,filter,csv}.js`, `theme/theme.js`, `modules/map-controller.js`, `public/_redirects` y 25 pruebas unitarias `node:test`.
### Security
- Fijados los SHA verificados de GitHub Actions en `.github/workflows/ci.yml`; añadidos `.gitleaks.toml` y `.github/dependabot.yml`.
