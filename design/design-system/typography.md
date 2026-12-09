# Tipografía e iconografía (provisional — Material Design 3)

- **Familia principal:** `Roboto, system-ui, sans-serif` (token `typography.family`).
- **Iconografía:** `Material Symbols Rounded` (token `typography.icons`).
- **Carga de fuentes:** compatible con CSP (`style-src 'self' https://fonts.googleapis.com`, `font-src https://fonts.gstatic.com`) con `font-display: swap` para evitar FOIT y proteger LCP/CLS.

## Escala tipográfica base (M3)

| Rol | Tamaño | Interlineado | Peso | Uso en SILMA |
|---|---|---|---|---|
| Display / Métrica principal | `2rem` (32 px) | `1.2` | `500` | Valor de precipitación en S04 y cifras KPI en S01 |
| Headline | `1.5rem` (24 px) | `1.3` | `500` | Títulos de página (`h1`) |
| Title | `1.125rem` (18 px) | `1.35` | `500` | Encabezados de tarjetas y secciones (`h2`/`h3`) |
| Body | `1rem` (16 px) | `1.5` | `400` | Contenido principal y lectura en S07/S08 |
| Body Small / Metadatos | `0.875rem` (14 px) | `1.45` | `400` | Fuente, fecha de pronóstico, hora Lima y notas |
| Label / Chips | `0.875rem` (14 px) | `1.2` | `500` | Chips de estado, botones, encabezados de tabla |

## Mapeo obligatorio de iconos por estado

| Nivel (`level`) | Etiqueta (`level_label`) | Icono Material Symbols |
|---|---|---|
| `normal` | `Normal` | `check_circle` |
| `vigilancia` | `Vigilancia` | `warning` |
| `umbral_alto` | `Umbral alto` | `error` |
| `sin_datos` | `Sin datos` | `help` |
