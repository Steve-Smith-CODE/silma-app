# silma-app

Frontend web de **SILMA — Sistema Libre de Monitoreo de Lluvias de Ayacucho** (Perú): **HTML5 + CSS3 modular Material Design 3 + JavaScript ES Modules + Leaflet 1.9.4**, convertido desde las 9 pantallas auditadas de Google Stitch (`S01`–`S09`).

> **Aviso:** Información referencial basada en pronóstico numérico. No es alerta temprana oficial ni sustituye a SENAMHI, INDECI o CENEPRED.

## Repositorios hermanos (multirepositorio independiente)
- El frontend y el integrador `silma` son públicos; `silma-api`, `silma-docs` y SILMA Project requieren acceso concedido por el propietario.
- Frontend (este repo): https://github.com/Steve-Smith-CODE/silma-app
- Backend API/MCP: https://github.com/Steve-Smith-CODE/silma-api
- Documentación y contratos: https://github.com/Steve-Smith-CODE/silma-docs

## Principios técnicos
- Sin frameworks JS (`React`/`Vue`/`Angular`/`Svelte`/`Next`) ni Tailwind CDN.
- Leaflet 1.9.4 vendorizado localmente (`public/assets/vendor/leaflet/`) para mantener **CSP estricto** (`script-src 'self'`).
- DOM seguro 100 % con `createEl`/`textContent` (cero `innerHTML`/`eval` con datos externos) y exportación CSV segura contra inyección de fórmulas.
- Accesibilidad objetivo **WCAG 2.2 AA**: tema claro/oscuro (`≥ 5.68:1`), icono + etiqueta textual en todos los estados, `skip-link`, teclado y alternativa tabular al mapa.

## Ejecutar y probar en local (Node.js >= 22)
```bash
npm ci
npm test                 # 30 pruebas (unitarias + integración HTTP + verificación HTML5/CSP)
npm run dev              # http://127.0.0.1:8788 con datos reales de Open-Meteo (caché 6 h)
npm run dev:fixture      # http://127.0.0.1:8788 con fixture determinista (vigente)
# Otros estados especiales S09:
node scripts/dev-server.mjs --fixture=caducado
node scripts/dev-server.mjs --fixture=sin_datos
```

## Estructura principal
- `public/` — directorio publicable en Cloudflare Pages (`index`, `mapa`, `provincias`, `alertas`, `reportes`, `transparencia`, `acerca`, `404`, `_headers`, `_redirects`, `css/`, `js/`, `assets/vendor/leaflet/`).
- `design/` — exportaciones de Stitch (`S01`–`S09` + `DESIGN.md`), `design-manifest.json` aprobado y sistema de diseño (`tokens.json`, contraste WCAG).
- `tests/` — `unit/`, `integration/`, `e2e/`, `accessibility/`, `visual/` y `playwright.config.js`.

Cartografía base: **© OpenStreetMap contributors**. Licencia del código propio: **MIT**.
