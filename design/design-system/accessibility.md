# Lista de control WCAG 2.2 AA — `silma-app`

- [ ] Contraste texto normal `≥ 4.5:1` y gráficos `≥ 3:1` en claro y oscuro (`colors.md`).
- [ ] Ningún estado depende únicamente del color (icono + etiqueta textual + borde en marcadores).
- [ ] Enlace «Saltar al contenido principal» y jerarquía única `h1` → `h2` → `h3`.
- [ ] Navegación completa por teclado con `:focus-visible` claramente visible.
- [ ] Objetivos táctiles `≥ 48×48 px`.
- [ ] Alternativa tabular directa al mapa Leaflet en S02.
- [ ] Reflow al 200 % sin scroll horizontal a 320 px.
- [ ] Respeto a `prefers-reduced-motion: reduce`.
- [ ] Sin `innerHTML` con datos provenientes de la API o parámetros URL (`utils/dom.js` usa `textContent`).
- [ ] Auditoría automática (axe-core en Playwright) y prueba manual tras aprobación Stitch (09.8/09.9).
