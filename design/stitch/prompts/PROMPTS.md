# Prompts de Stitch para SILMA (fase 09.2)

Pega **un prompt por mensaje**, en orden. Stitch rinde mejor pantalla por pantalla que con todo junto.
Después de cada generación, usa los prompts de ajuste cortos de la sección final.

---

## P00 — Sistema de diseño (primer mensaje del proyecto)

```
Proyecto: SILMA — Sistema Libre de Monitoreo de Lluvias de Ayacucho (Perú). Aplicación web pública e informativa de precipitación pronosticada para 11 provincias. Toda la interfaz en español.

Identidad propia, inspirada en el estilo de Google Weather y Google Maps, pero SIN logotipos, marcas ni referencias a Google. Material Design 3: tipografía Roboto, iconos Material Symbols Rounded, superficies tonales, tarjetas con esquinas redondeadas de 12–16 px, elevación suave, espaciado en múltiplos de 4/8 px. Sin glassmorphism, sin gradientes decorativos, sin animaciones llamativas.

Tema claro:
- Fondo #F8FAFD, superficies #FFFFFF, texto principal #1F1F1F, texto secundario #5F6368
- Primario #1A73E8 (botones rellenos); texto/enlaces primarios #0B57D0
- Estados (relleno de marcadores y chips): normal #34A853, vigilancia #FBBC04, umbral alto #EA4335, sin datos #9AA0A6
- Texto de estado sobre fondo claro: normal #137333, vigilancia #7A5900, umbral alto #B3261E, sin datos #5F6368
Tema oscuro:
- Fondo #202124, superficies #2D2E31, texto #E8EAED
- Primario #8AB4F8; estados: normal #81C995, vigilancia #FDD663, umbral alto #F28B82, sin datos #BDC1C6

Reglas de accesibilidad (WCAG 2.2 AA): el color NUNCA es el único indicador — cada estado lleva icono y texto ("Normal", "Vigilancia", "Umbral alto", "Sin datos"). Objetivos táctiles de 48 px, foco visible, contraste mínimo 4.5:1 en texto.

Contenido: todos los datos son de PROTOTIPO y deben verse como tales. Los estados son referenciales, no avisos oficiales. Incluir siempre un aviso breve: "Información referencial basada en pronóstico. No es alerta oficial ni sustituye a SENAMHI, INDECI o CENEPRED."

No incluir: publicidad, pagos, planes premium, registro de usuarios, notificaciones push, históricos, ni funciones que no se piden.

Genera primero una hoja de estilo/sistema de componentes: top app bar, navigation rail, navigation bar inferior, tarjetas de indicador, chips de estado (los 4), botones, campo de búsqueda, lista, tabla, snackbar, skeleton de carga y estado vacío, en tema claro y oscuro.
```

## P01 — S01 Dashboard regional (desktop 1440 px)

```
Pantalla S01 "Inicio" en desktop 1440 px, tema claro, usando el sistema de diseño anterior.

- Top app bar: nombre "SILMA" con un icono de gota (Material Symbol "water_drop"), subtítulo "Lluvias de Ayacucho", campo de búsqueda "Buscar provincia", botón de tema claro/oscuro, botón "Actualizar" y texto "Actualizado: 08/12/2026 10:00 (hora de Lima)".
- Navigation rail a la izquierda: Inicio, Mapa, Provincias, Vigilancia, Reportes, Transparencia, Acerca de.
- Banner de aviso discreto con icono "info": texto de carácter referencial.
- Fila de 5 tarjetas de indicador: Total provincias 11 · Normal 6 · Vigilancia 3 · Umbral alto 2 · Sin datos 0. Cada una con icono y texto de estado, no solo color.
- Bloque principal: mapa de la región de Ayacucho (ocupa ~2/3 del ancho) con 11 marcadores circulares coloreados por estado y con borde oscuro; leyenda con los 4 estados; a la derecha (1/3) una lista "Provincias con mayor precipitación" con nombre, valor en mm y chip de estado.
- Pie: "Fuente: Open-Meteo (CC BY 4.0) · Pronóstico diario · Umbrales de demostración v0.1".

Provincias: Huamanga, Cangallo, Huanca Sancos, Huanta, La Mar, Lucanas, Parinacochas, Páucar del Sara Sara, Sucre, Víctor Fajardo, Vilcashuamán. Marca los valores como "Datos de prototipo".
```

## P02 — S02 Mapa

```
Pantalla S02 "Mapa" desktop 1440 px. Mapa a pantalla casi completa con: buscador de provincia arriba a la izquierda, chips de filtro por estado (Normal, Vigilancia, Umbral alto, Sin datos), control de capas (solo "Precipitación diaria" y "Mapa base"), leyenda abajo a la izquierda y atribución del mapa abajo a la derecha ("© OpenStreetMap contributors").
Al seleccionar un marcador se abre un panel lateral derecho de detalle: nombre de provincia, valor "12.4 mm", periodo "Acumulado diario (24 h)", chip de estado, umbrales "Vigilancia ≥ 7.5 mm · Umbral alto ≥ 15 mm", fuente, fecha de pronóstico, hora de generación, vigencia ("Vigente") y nota "Un punto no representa toda la provincia". Botón "Ver detalle". Incluye un botón alternativo "Ver como tabla" para cuando el mapa no cargue.
```

## P03 — S03 Catálogo de provincias

```
Pantalla S03 "Provincias" desktop 1440 px. Grilla de 11 tarjetas (una por provincia) con nombre, capital ("por validar"), precipitación en mm, chip de estado con icono y texto, y enlace "Ver detalle". Encima: buscador, filtro por estado y orden (nombre / mayor precipitación). Ofrecer también vista de tabla accesible con encabezados: Provincia, Precipitación (mm), Estado, Vigencia.
```

## P04 — S04 Detalle de provincia

```
Pantalla S04 "Detalle de provincia" (ejemplo: Huamanga) desktop 1440 px. Migas de pan "Provincias / Huamanga". Tarjeta principal grande con el valor "12.4 mm" y chip "Vigilancia". Secciones en tarjetas: Pronóstico (valor, unidad, periodo diario, fecha de pronóstico, hora de generación, vigencia), Umbrales aplicados (barra horizontal 0–25 mm con marcas en 7.5 y 15 y la posición del valor), Ubicación (mini mapa con el punto representativo y la celda del modelo a 1.2 km), Fuente y licencia (Open-Meteo, CC BY 4.0), Limitaciones (lista: referencial, pronóstico no observación, un punto no representa la provincia, umbrales de demostración). Sin gráficos históricos.
```

## P05 — S05 Vigilancia referencial

```
Pantalla S05 "Vigilancia" desktop 1440 px. Título "Vigilancia referencial" con aviso destacado (no alarmista) de que no es una alerta oficial y enlace a SENAMHI e INDECI. Dos secciones: "Umbral alto" (2 provincias) y "Vigilancia" (3 provincias), cada fila con provincia, valor en mm, umbral superado y vigencia. Estado vacío para cuando no haya provincias: icono "check_circle" y texto "Ninguna provincia supera los umbrales de demostración en el pronóstico vigente".
```

## P06 — S06 Reportes

```
Pantalla S06 "Reportes" desktop 1440 px. Reporte diario del pronóstico vigente: resumen regional (conteo por estado, máximo regional), gráfico de barras horizontales de precipitación por provincia ordenado de mayor a menor con líneas de referencia en 7.5 y 15 mm, y tabla de comparación seleccionando 2 a 11 provincias. Botones "Imprimir" y "Descargar CSV". NO incluir series históricas ni tendencias.
```

## P07 — S07 Transparencia

```
Pantalla S07 "Transparencia" desktop 1440 px, diseño de lectura (ancho máximo ~840 px). Secciones con títulos: Fuentes de datos y licencias, Metodología (actualización cada 6 horas, validación del lote completo), Umbrales y su estado de validación, Vigencia de los datos (vigente ≤ 8 h, retrasado 8–12 h, caducado > 12 h), Limitaciones, Versiones del sistema, Repositorios de código (MIT), Arquitectura (diagrama simple: Open-Meteo → Worker → almacenamiento → API → web).
```

## P08 — S08 Acerca del sistema

```
Pantalla S08 "Acerca de" desktop 1440 px. Qué es SILMA, para quién es, qué NO es. Tarjetas: API REST (lista de rutas /api/v1/...), Servidor MCP para asistentes de IA (endpoint /mcp, herramientas de solo lectura), Licencia MIT, Código abierto (tres repositorios). Contacto genérico sin datos personales.
```

## P09 — S09 Estados especiales

```
Genera variantes de la pantalla S01 para estados especiales, desktop 1440 px:
1. Cargando: skeletons en tarjetas y mapa.
2. Error de conexión: snackbar "No se pudo conectar con la API" con botón Reintentar; se mantienen los últimos datos con aviso.
3. Datos retrasados: banner ámbar "Actualización retrasada: datos con más de 8 horas".
4. Datos caducados: todos los marcadores en gris con texto "Caducado", banner "Datos caducados: solo referencia, no representan la condición actual".
5. Sin datos: tarjetas con "—" (nunca 0) y mensaje "Aún no hay datos disponibles".
6. Sin conexión (offline).
7. Mantenimiento.
8. Página 404 "Página no encontrada" con enlace a Inicio.
```

## P10 — Responsive y tema oscuro (por cada pantalla aprobada)

```
Genera la versión de esta pantalla para tablet 768 px: navigation rail compacto, panel de detalle como hoja adaptable.
```
```
Genera la versión de esta pantalla para móvil 390 px: barra de navegación inferior con 5 destinos (Inicio, Mapa, Provincias, Vigilancia, Más), detalles en bottom sheet, tarjetas de indicador en carrusel horizontal o grilla 2×3.
```
```
Genera la versión de laptop 1280 px de esta pantalla.
```
```
Genera esta misma pantalla en tema oscuro usando los colores oscuros definidos.
```

---

## Prompts de ajuste (cortos, uno por mensaje)

- `Añade icono y texto a cada chip de estado; el color no puede ser el único indicador.`
- `Quita cualquier logotipo o referencia a Google.`
- `Reemplaza los valores 0 de "Sin datos" por "—".`
- `Etiqueta los datos como "Datos de prototipo".`
- `Aumenta el contraste del texto secundario a #5F6368 sobre fondo claro.`
- `Reduce la elevación de las tarjetas y usa superficies tonales.`
