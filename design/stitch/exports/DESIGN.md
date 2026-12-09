---
name: "SILMA — Sistema de Diseño"
description: "Sistema de diseño Material Design 3 claro y accesible (WCAG 2.2 AA) para SILMA, plataforma pública de monitoreo referencial de lluvias en Ayacucho, Perú."
---

## Overview

SILMA (Sistema Libre de Monitoreo de Lluvias de Ayacucho) presenta información hidrometeorológica referencial de forma clara, serena y cívica para la ciudadanía y equipos técnicos de las 11 provincias de Ayacucho. La estética se inspira en la legibilidad cartográfica y meteorológica de Material Design 3: superficies limpias y tonales, jerarquía tipográfica nítida, tarjetas con esquinas redondeadas de 12 a 16 px, elevación suave y codificación de estado accesible que siempre combina color, icono y etiqueta textual.

Queda estrictamente prohibido el uso de glassmorphism (`backdrop-blur`), gradientes decorativos, logotipos o marcas comerciales externas, publicidad, flujos de pago, registro de usuarios o datos históricos. Toda la interfaz se redacta en español.

## Colors

La paleta combina un fondo frío muy claro (`#F8FAFD`) con tarjetas blancas (`#FFFFFF`) y un azul primario institucional (`#1A73E8`) con enlaces de alto contraste (`#0B57D0`). Los cuatro estados de precipitación (Normal, Vigilancia, Umbral alto, Sin datos) separan el color de relleno para marcadores cartográficos del color de texto accesible sobre fondos claros, garantizando contraste WCAG 2.2 AA (>= 4.5:1) en etiquetas y chips. El tema oscuro mantiene superficies neutras profundas sin negro puro.

```yaml
colors:
  status-normal-fill: "#34A853"
  status-vigilancia-fill: "#FBBC04"
  status-umbral-alto-fill: "#EA4335"
  status-sin-datos-fill: "#9AA0A6"
  status-normal-text: "#137333"
  status-vigilancia-text: "#7A5900"
  status-umbral-alto-text: "#B3261E"
  status-sin-datos-text: "#5F6368"
  light:
    primary: "#1A73E8"
    on-primary: "#FFFFFF"
    primary-container: "#D8E2FF"
    on-primary-container: "#001A41"
    link: "#0B57D0"
    secondary: "#475E8C"
    on-secondary: "#FFFFFF"
    secondary-container: "#EDF0FF"
    on-secondary-container: "#15305B"
    background: "#F8FAFD"
    on-background: "#1F1F1F"
    surface: "#F8FAFD"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F5FA"
    surface-container: "#EDF1F8"
    surface-container-high: "#E6EBF3"
    on-surface: "#1F1F1F"
    on-surface-variant: "#5F6368"
    outline: "#747780"
    outline-variant: "#DADCE0"
    status-normal-container: "#E6F4EA"
    status-vigilancia-container: "#FEF7E0"
    status-umbral-alto-container: "#FCE8E6"
    status-sin-datos-container: "#F1F3F4"
    info-container: "#E8F0FE"
    on-info-container: "#174EA6"
  dark:
    primary: "#ADC7FF"
    on-primary: "#002E68"
    primary-container: "#004493"
    on-primary-container: "#D8E2FF"
    link: "#8AB4F8"
    secondary: "#AFC7FB"
    on-secondary: "#15305B"
    secondary-container: "#2E4673"
    on-secondary-container: "#D8E2FF"
    background: "#10131A"
    on-background: "#E3E3E8"
    surface: "#10131A"
    surface-container-lowest: "#0B0E15"
    surface-container-low: "#191C23"
    surface-container: "#1D2027"
    surface-container-high: "#272A31"
    on-surface: "#E3E3E8"
    on-surface-variant: "#C1C6D6"
    outline: "#8B909F"
    outline-variant: "#414754"
    status-normal-container: "#003914"
    status-vigilancia-container: "#402D00"
    status-umbral-alto-container: "#690002"
    status-sin-datos-container: "#2B3136"
    info-container: "#172E54"
    on-info-container: "#D8E2FF"
```

## Typography

Toda la interfaz utiliza **Roboto** para titulares, etiquetas y cuerpo de texto, aprovechando `tabular-nums` en cifras de precipitación (mm), conteos provinciales y marcas horarias. Los iconos utilizan **Material Symbols Rounded** con relleno y peso uniformes.

Icons: Material Symbols Rounded

```yaml
typography:
  display-lg:
    fontFamily: "Roboto"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 44px
    letterSpacing: -0.25px
  display-lg-mobile:
    fontFamily: "Roboto"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Roboto"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Roboto"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Roboto"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0.15px
  body-md:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.25px
  body-sm:
    fontFamily: "Roboto"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.25px
  label-lg:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Roboto"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Roboto"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

La aplicación web de escritorio (1440 px) combina una barra superior fija (`Top App Bar` de 64 px), un riel de navegación izquierdo (`Navigation Rail` de 88 px) y un área principal fluida con malla de 12 columnas y espaciado estricto en múltiplos de 8 px (con medio paso de 4 px para ajustes finos dentro de chips y botones).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

La jerarquía visual se construye mediante **capas tonales** (`#F8FAFD` como lienzo base y `#FFFFFF` para tarjetas principales) combinadas con bordes sutiles de 1 px (`outline-variant`) y **elevación suave** (`shadow-sm`) únicamente en tarjetas interactivas y controles flotantes sobre el mapa. No se emplean desenfoques de fondo (`backdrop-blur`), sombras pesadas ni gradientes decorativos.

## Shapes

Las tarjetas de indicadores, el contenedor del mapa y el panel lateral de provincias utilizan esquinas redondeadas de **12 px a 16 px** (`rounded-md` y `rounded-lg`), mientras que los botones, buscador y chips de estado emplean formato cápsula (`rounded-full`) propio de Material Design 3.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son sobrias y rápidas: los cambios de estado en botones, chips y marcadores responden en 120 ms, y la apertura de paneles o tarjetas de detalle desacelera suavemente en 220 ms. No existen animaciones decorativas en bucle.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

El tono es **informativo, claro y cívico**: comunica pronósticos de precipitación con precisión sin generar alarma ni lenguaje sensacionalista.

- **Mayúsculas:** Tipo oración en títulos, botones, banners y etiquetas de navegación.
- **Terminología:** Usar siempre *Normal*, *Vigilancia*, *Umbral alto* y *Sin datos*. Indicar explícitamente *Datos de prototipo* y *Información referencial* para evitar confusión con alertas oficiales.
- **Unidades y fechas:** Precipitación en milímetros (`mm`) con un decimal cuando corresponda; fecha y hora en formato `DD/MM/AAAA HH:MM (hora de Lima)`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Banner** → `@components/banner.html` — `banner-info`, `banner-with-action`, `banner-dismissible`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
