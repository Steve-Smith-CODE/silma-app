# Sistema de color y contraste (provisional — pendiente aprobación 09.3)

Fuente de verdad: [`tokens.json`](tokens.json) y análisis inicial en [`contrast-report.md`](contrast-report.md).

## Problema detectado en paleta base sobre fondo claro (`#F8FAFD`)
Los colores de relleno base (`normal #34A853` → 2.92:1, `vigilancia #FBBC04` → 1.63:1, `sin datos #9AA0A6` → 2.53:1) **no cumplen WCAG AA** para texto ni elementos gráficos sin borde oscuro. Por ello se separan **colores de relleno/marcador** (con borde contrastado e icono/texto) de **colores de texto sobre superficie clara (`on-light`)**.

## Contraste verificado — variantes propuestas `on-light` (vs `#F8FAFD` / `#FFFFFF`)

| Token | Hex | Fondo | Relación WCAG | Cumple AA (≥ 4.5:1) |
|---|---|---|---|---|
| `color.on-light.text` | `#1F1F1F` | `#F8FAFD` | `15.76:1` | Sí (AAA) |
| `color.on-light.text-secondary` | `#5F6368` | `#FFFFFF` | `6.05:1` | Sí |
| `color.on-light.primary-text` | `#0B57D0` | `#F8FAFD` | `6.11:1` | Sí |
| `color.on-light.normal` | `#137333` | `#F8FAFD` | `5.69:1` | Sí |
| `color.on-light.vigilancia` | `#7A5900` | `#F8FAFD` | `6.17:1` | Sí |
| `color.on-light.umbral-alto` | `#B3261E` | `#F8FAFD` | `6.25:1` | Sí |
| `color.on-light.sin-datos` | `#5F6368` | `#F8FAFD` | `5.79:1` | Sí |

## Contraste verificado — tema oscuro (`dark`)

| Token | Hex | vs fondo `#202124` | vs superficie `#2D2E31` | Cumple AA (≥ 4.5:1) |
|---|---|---|---|---|
| `color.dark.text` | `#E8EAED` | `13.36:1` | `11.26:1` | Sí (AAA) |
| `color.dark.primary` | `#8AB4F8` | `7.64:1` | `6.44:1` | Sí |
| `color.dark.normal` | `#81C995` | `8.22:1` | `6.93:1` | Sí |
| `color.dark.vigilancia` | `#FDD663` | `11.48:1` | `9.68:1` | Sí (AAA) |
| `color.dark.umbral-alto` | `#F28B82` | `6.74:1` | `5.68:1` | Sí |
| `color.dark.sin-datos` | `#BDC1C6` | `8.90:1` | `7.50:1` | Sí |

**Regla invariante:** el color nunca es el único portador de significado. Cada estado siempre incluye icono y etiqueta textual.
