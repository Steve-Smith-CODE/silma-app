# Catálogo de componentes Material Design 3 (fase 09.2 / 09.4)

Estado: **especificación previa a aprobación Stitch (09.3)**. Los componentes definitivos se convertirán a HTML5/CSS3/ES Modules sin frameworks ni Tailwind (ADR 0028).

| Componente | Pantallas | Requisitos clave de estado y accesibilidad |
|---|---|---|
| **Top App Bar** | S01–S09 | Título SILMA (`water_drop`), buscador, botón tema claro/oscuro (`aria-pressed`), botón actualizar y marca temporal `America/Lima` |
| **Navigation Rail / Bottom Bar** | S01–S09 | Rail a `≥ 768 px`, barra inferior (5 destinos) a `< 768 px`, `aria-current="page"`, objetivos `≥ 48 px` |
| **Banner de aviso** | S01–S09 | Carácter referencial permanente; variantes de estado `retrasado` (ámbar) y `caducado` (gris) con `role="status"` |
| **Tarjetas KPI** | S01, S06 | Total 11, Normal, Vigilancia, Umbral alto, Sin datos; muestran `—` cuando `freshness === "sin_datos"` |
| **Chips de estado y filtro** | S01–S06 | Icono + texto obligatorio; chips de filtro usan `aria-pressed` |
| **Panel lateral / Bottom sheet** | S02 | Detalle provincial con valor, periodo 24 h, umbrales, distancia de grilla, vigencia y cierre por teclado (`Escape`) |
| **Tabla accesible** | S02 (fallback), S03, S05, S06 | `<th scope="col">`, ordenamiento con `aria-sort`, sin truncar unidad `mm` |
| **Snackbar** | S09 / global | Errores de red con botón «Reintentar», `aria-live="polite"`, sin borrar datos previos en caché |
| **Skeletons y estados vacíos** | S01–S06, S09 | `aria-busy="true"` durante carga; estados vacíos claros para sin alertas, sin resultados de búsqueda y sin datos |
