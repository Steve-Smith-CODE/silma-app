# Guía de trabajo en Stitch — SILMA (fase 09.2)

Verificado el 2026-12-08: `stitch.withgoogle.com` redirige a `https://stitch.google.com/`.
Requiere cuenta Google (mayor de 18 años). Gratis con cuota mensual de generaciones; el contador está en Configuración.

## 1. Crear el proyecto
1. Entra a https://stitch.google.com/ con tu cuenta Google.
2. Elige **Web** (no App móvil): las variantes móviles se generan después desde cada pantalla.
3. Modo: usa el modo **estándar** para iterar; reserva el modo más avanzado (cuota menor) para las versiones finales.
4. Nombre del proyecto: `SILMA`.

## 2. Generar en este orden
| Paso | Prompt | Resultado esperado |
|---|---|---|
| 1 | P00 | Sistema de componentes claro/oscuro |
| 2 | P01 | S01 Inicio 1440 px |
| 3 | P02–P08 | S02–S08 1440 px |
| 4 | P09 | S09 estados especiales |
| 5 | P10 | 1280 / 768 / 390 px y tema oscuro de cada pantalla |

Revisa cada pantalla antes de pasar a la siguiente. Si algo sale mal, corrige con un prompt de ajuste corto en vez de regenerar todo (ahorra cuota).

## 3. Lista de control por pantalla (antes de aprobarla)
- [ ] Sin logotipos ni marca Google
- [ ] Cada estado tiene icono + texto (no solo color)
- [ ] Aviso "referencial / no es alerta oficial" visible
- [ ] Fuente, fecha, unidad (mm), periodo y vigencia visibles donde hay datos
- [ ] "Sin datos" se muestra como "—", nunca 0
- [ ] Datos marcados como "de prototipo"
- [ ] Nada de pagos, publicidad, registro, históricos
- [ ] Texto legible (contraste) en claro y oscuro

## 4. Exportar y guardar (por cada pantalla aprobada)
Guarda en `app/design/stitch/exports/<ID>/`, por ejemplo `exports/S01/`:
- `codigo.zip` — exportación de código (HTML + Tailwind; yo lo convierto a HTML/CSS/ES Modules sin Tailwind, ADR 0028)
- `DESIGN.md` — si Stitch lo ofrece al exportar (reglas de color, tipografía, espaciado)
- `S01-1440-claro.png`, `S01-1440-oscuro.png`, `S01-1280.png`, `S01-768.png`, `S01-390.png` — capturas (en `screenshots/` también vale)
- `prompt-usado.txt` — el prompt exacto, incluidos los ajustes

Y anota en `design-manifest.json`: enlace del proyecto Stitch, fecha y versión. Yo completo el resto.

No subas a la carpeta nada con datos personales ni credenciales.

## 5. Entrega
Cuando tengas exportadas al menos S01 y S02 (las que definen la estructura), avísame. Yo:
1. reviso el código exportado (scripts, rastreadores, URLs, licencias, accesibilidad);
2. extraigo los tokens a `design-system/tokens.json`;
3. te pido la aprobación formal (09.3) y luego implemento (09.4–09.10).
