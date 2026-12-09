# silma-app — Claude Code
- No programar UI definitiva sin diseño Stitch aprobado (`design/stitch/design-manifest.json` → approved).
- DOM solo con `textContent`/creación de nodos; nunca `innerHTML` con datos externos; sin `eval`.
- Todo acceso a la API pasa por `public/js/services/api-client.js`.
- Mostrar siempre fuente, fechas, unidad, vigencia y carácter referencial. Color nunca como único indicador.
