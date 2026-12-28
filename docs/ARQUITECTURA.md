# Arquitectura de GlyphRing

Esta guía explica cómo está organizado el código de GlyphRing, qué reglas protegen su estabilidad y exactamente qué archivos debes abrir si quieres añadir o cambiar una funcionalidad.

---

## 1. Las 3 capas del proyecto

GlyphRing separa la lógica pura del motor, el acceso a APIs del navegador y la interfaz gráfica en tres capas estrictas, conectadas por una capa fina de estado reactivo (`src/stores/`):

```text
src/
├── core/         # Capa 1: Motor puro en TypeScript (sin DOM, sin Svelte, sin navegador)
│   ├── types/    # Contratos de datos: Glyph, Rule, SealAST, SealLayout
│   ├── parser/   # Tokenizador, resolución de tokens y motor de reglas semánticas
│   ├── layout/   # Geometría polar, reparto en anillos concéntricos y modos de compuestos
│   ├── filters/  # Filtros procedurales SVG (clean, chalk, blood, glow) y PRNG determinista
│   ├── svg/      # Parser/sanitizador XML, cálculo de BBox, normalizador, aros, marcas y ensamblador
│   ├── storage/  # Interfaz KVStore, repositorio tipado y validación/fusión de GlyphPack (.json)
│   └── export/   # Preparación de SVG autocontenido y pipeline PNG 2K/4K (vía Rasterizer)
├── platform/     # Capa 2: Adaptadores del navegador (IndexedDB, DOM getBBox, Canvas, descargas)
├── stores/       # Puente reactivo en Svelte 5 ($state / $derived) entre core, platform y UI
└── components/   # Capa 3: Interfaz en Svelte 5 + Tailwind CSS
    ├── layout/   # Paneles contenedores (únicos que componen otros .svelte)
    ├── library/  # Componentes hoja del panel izquierdo (glifos, reglas, paquetes)
    ├── canvas/   # Lienzo interactivo (pan/zoom) y barra de exportación
    └── editor/   # Cántico, estética/filtros y controles de geometría
```

### Qué vive en cada capa

1. **`src/core/` (lógica pura)**
   Toda la matemática, el parser, el ensamblaje de SVG, los filtros procedurales y la validación de paquetes viven aquí como funciones puras en TypeScript. No toca `window`, `document`, `DOMParser` ni `indexedDB`. Cuando necesita algo del navegador (guardar datos, medir un SVG o rasterizar a PNG), recibe una interfaz inyectada (`KVStore`, `MeasureFn` o `Rasterizer`). Por eso toda la suite de `tests/` corre directamente en Node con Vitest, sin navegador.

2. **`src/platform/` (adaptadores del navegador)**
   Son cuatro archivos pequeños que implementan las interfaces del core usando APIs del navegador:
   - `src/platform/idbStore.ts` → implementa `KVStore` sobre IndexedDB (`glyphring-db`).
   - `src/platform/domMeasure.ts` → implementa `MeasureFn` usando un `<svg>` oculto y `getBBox()`.
   - `src/platform/canvasRasterizer.ts` → implementa `Rasterizer<Blob>` dibujando el SVG en un `<canvas>` transparente.
   - `src/platform/download.ts` → dispara descargas locales (`downloadBlob`, `downloadText`).

3. **`src/components/` (interfaz visual)**
   Componentes Svelte 5 que muestran datos y delegan acciones a los stores:
   - `src/components/layout/` (`AppShell.svelte`, `LibraryPanel.svelte`, `CanvasPanel.svelte`, `InspectorPanel.svelte`) ensambla la estructura de tres columnas.
   - El resto (`library/`, `canvas/`, `editor/`) son componentes hoja independientes: leen estado reactivo de `src/stores/editorStore.svelte.ts` o `src/stores/libraryStore.svelte.ts` y llaman a sus métodos.

---

## 2. Reglas del proyecto y `npm run check:lines`

Para evitar archivos gigantes, acoplamiento con el navegador o componentes enredados, el repositorio impone **tres leyes verificadas automáticamente** por `scripts/check-lines.mjs` y por TypeScript:

| Ley | Regla | Cómo se exige |
| :--- | :--- | :--- |
| **Ley 1** | **≤ 150 líneas por archivo** (aviso `⚠` a partir de 120) en todos los `.ts`, `.js`, `.mjs`, `.svelte` y `.css` de `src/`, `tests/` y `scripts/`. | `npm run check:lines` |
| **Ley 2** | **Core 100 % puro sin DOM:** ningún archivo en `src/core/` puede importar nada fuera de `src/core/` ni usar APIs del navegador. | `npm run check:lines` + `tsconfig.core.json` (`"lib": ["ES2022"], "types": []`) |
| **Ley 3** | **Aislamiento de componentes:** ningún `.svelte` fuera de `src/components/layout/` puede importar otro componente dentro de `src/components/`. | `npm run check:lines` |

### Cómo funciona `npm run check:lines`

Ejecuta `node scripts/check-lines.mjs`, que:
1. Recorre recursivamente `src/`, `tests/` y `scripts/`.
2. Cuenta las líneas de cada archivo y lista los 8 más largos.
3. Marca advertencia (`⚠`) si un archivo supera 120 líneas y error (`✖`) si supera 150.
4. Inspecciona todos los `import` y `export ... from` dentro de `src/core/` para garantizar que solo apuntan a rutas relativas dentro del propio `src/core/`.
5. Inspecciona los componentes fuera de `src/components/layout/` para bloquear cualquier importación de otro componente en `src/components/`.
6. Termina con código de salida `1` si detecta cualquier infracción.

Antes de dar por bueno un cambio en el código, ejecuta siempre la terna completa:

```bash
npm run check:lines && npm run check && npm test
```

---

## 3. Flujo de datos: del cántico al SVG y al PNG

```mermaid
flowchart TD
  UI["ChantInput.svelte (texto del cántico)"] --> Store["editorStore.svelte.ts ($state / $derived)"]
  Lib["libraryStore.svelte.ts (glifos + reglas)"] --> Parse

  subgraph Core["src/core/ (100 % puro, sin DOM)"]
    Parse["parser/index.ts · parse(): tokenize → resolveNodes → applyRules"]
    Layout["layout/index.ts · layoutSeal(): allocateRings → placeCompound"]
    Filter["filters/index.ts · buildFilterPayload(): clean / chalk / blood / glow"]
    Asm["svg/assembler.ts · assembleSeal(): aros + glifos + marcas + filtros"]
    ToSvg["export/toSvg.ts · prepareSvgForExport()"]
    ToPng["export/toPng.ts · prepareSvgForPng() + exportToPng()"]

    Parse -- "SealAST" --> Layout
    Layout -- "SealLayout" --> Filter
    Layout --> Asm
    Parse --> Asm
    Filter -- "FilterPayload" --> Asm
    Asm -- "svgString" --> ToSvg
    Asm -- "svgString" --> ToPng
  end

  Store --> Parse
  Asm -- "editorStore.svgString" --> View["SealViewport.svelte (vista previa en vivo)"]
  Bar["ExportBar.svelte"] --> ToSvg
  Bar --> ToPng

  subgraph Platform["src/platform/ (navegador)"]
    Raster["canvasRasterizer.ts (Canvas 2D transparente)"]
    DL["download.ts (downloadText / downloadBlob)"]
  end

  ToSvg --> DL
  ToPng --> Raster
  Raster -- "Blob PNG 2K/4K" --> DL
```

En `src/stores/editorStore.svelte.ts`, las propiedades derivadas (`ast`, `layout`, `filterPayload`, `svgString`) están encadenadas con `$derived`. Cualquier cambio en el cántico, los sliders, el estilo o la biblioteca recalcula la cadena automáticamente y actualiza `SealViewport.svelte` al instante.

---

## 4. ¿Dónde tocar si quiero modificar algo?

### Agregar un filtro procedural nuevo

1. **Crea el filtro** en `src/core/filters/<nombre>.ts` exportando un objeto que cumpla la interfaz `SealFilter` (definida en `src/core/filters/types.ts`).
   - Declara sus controles en `params` usando `RangeParamSpec` (`type: 'range'`) o `ColorParamSpec` (`type: 'color'`).
   - Implementa `build(params, ctx)` devolviendo un `FilterPayload` (`{ defs?, rootFilter?, rootAttrs?, overlay? }`).
   - Si necesitas aleatoriedad reproducible, usa `createRng(ctx.seed)` de `src/core/filters/random.ts`.
   - Toma como plantilla `src/core/filters/chalk.ts`, `src/core/filters/glow.ts` o `src/core/filters/blood.ts`.
2. **Añade el identificador** a la unión `FilterId` en `src/core/filters/types.ts`.
3. **Regístralo** en el array `FILTERS` dentro de `src/core/filters/index.ts`.
4. **UI automática (y botón de semilla opcional):** `src/components/editor/StylePicker.svelte` dibuja automáticamente el botón del filtro y todos sus sliders/selectores de color a partir de `FILTERS`. Solo necesitas editar `StylePicker.svelte` si tu filtro usa `ctx.seed` y quieres habilitar el botón `↻ Semilla` (condición `{#if active.id === 'chalk' || active.id === 'blood'}`).
5. **Pruebas:** añade cobertura en `tests/core/filters/filters.test.ts`.

### Agregar un modificador de nodo (o de anillo)

- **Para un modificador de nodo** (aplicable con `target`: `'self'`, `'next'` o `'prev'`):
  1. Abre `src/core/svg/nodeMarks.ts` y añade una nueva entrada en el objeto `REGISTRY`.
  2. La función recibe `(anchor: NodeAnchor, parts: readonly Placement[])` y devuelve el fragmento SVG. Usa el helper `targetsOf(anchor, parts)` para dibujar sobre cada parte real del nodo (funciona tanto en nodos simples como en compuestos) y añade `vector-effect="non-scaling-stroke"` en los trazos.
  3. No hace falta tocar la UI: `NODE_MODIFIER_NAMES` se calcula desde `Object.keys(REGISTRY)` y `src/components/library/RuleList.svelte` lo muestra automáticamente.
  4. Añade un caso en `tests/core/svg/assembler.test.ts`.

- **Para un modificador de anillo** (aplicable con `target`: `'ring:outer'` o `'ring:current'`):
  1. Abre `src/core/svg/borders.ts` y añade tu función en `REGISTRY` (recibe `(ring: RingSpec, center: Point)`).
  2. `RING_MODIFIER_NAMES` alimenta automáticamente el selector en `src/components/library/RuleList.svelte`.

### Cambiar el layout de anillos o compuestos

| Qué quieres cambiar | Archivo exacto |
| :--- | :--- |
| Valores por defecto (`size`, `outerRadius`, `minRadius`, `maxPerRing`, `ringGap`, `glyphSize`, `startAngle`, etc.) y rangos seguros (`MAX_PER_RING_RANGE`, `GLYPH_SIZE_RANGE` `36–220px`, `OUTER_RADIUS_RANGE` `160–420px`) | `src/core/layout/config.ts` (`DEFAULT_LAYOUT`, `resolveLayoutConfig`) |
| Cómo se reparten los nodos entre anillos, auto-encuadre de 1 anillo sin recortar el `viewBox` (`OUTER_EDGE_RATIO`), capacidad proporcional de anillos interiores, compresión automática de `ringGap`, `SLOT_FILL` y `BAND_FILL` | `src/core/layout/ringAllocator.ts` |
| Disposición de nodos compuestos (`radial`, `cluster` con empaquetado de cajas cuadradas √2 para evitar solapes y respetar el aro exterior, `arc`) | `src/core/layout/compoundLayout.ts` |
| Cálculos polares, ángulos y cuerdas entre vecinos | `src/core/layout/geometry.ts` |
| Orquestación de `layoutSeal` y orientación de glifos (`rotateGlyphs`) | `src/core/layout/index.ts` |
| Tipos `LayoutConfig`, `CompoundMode`, `RingSpec`, `Placement` | `src/core/types/layout.ts` |
| Controles y rangos de los sliders en el inspector derecho (incluido **Radio base** `160–420px` y **Tamaño de glifo** `36–220px`) | `src/components/editor/LayoutSliders.svelte` |
| Pruebas del layout | `tests/core/layout/rings.test.ts`, `tests/core/layout/compounds.test.ts`, `tests/core/layout/geometry.test.ts` |

### Ajustar la exportación PNG (y SVG)

| Qué quieres cambiar | Archivo exacto |
| :--- | :--- |
| Resoluciones permitidas (`PngResolution`, `PNG_RESOLUTIONS`), validación de rango (`64..8192`) y escalado de `stroke-width` para que `non-scaling-stroke` mantenga su grosor relativo en 2K/4K (`scaleRootStrokeWidth`) | `src/core/export/toPng.ts` |
| Limpieza de filtros procedurales, sustitución de `currentColor`, cabecera XML e inyección de `width`/`height` | `src/core/export/toSvg.ts` |
| Rasterizado del SVG sobre `<canvas>` con fondo transparente y codificación a `image/png` | `src/platform/canvasRasterizer.ts` |
| Descarga de archivos en el navegador | `src/platform/download.ts` |
| Nombres de archivo descargados (`glyphring-<filtro>-<res>px.png`) y manejo de estado `exporting` / `exportError` | `src/stores/editorStore.svelte.ts` |
| Botones `SVG limpio`, `SVG con filtro`, `PNG 2K` y `PNG 4K` | `src/components/canvas/ExportBar.svelte` |
| Pruebas de exportación | `tests/core/export/export.test.ts` |

---

*Ver también: [README.md](../README.md) · [CREAR_GLIFOS.md](./CREAR_GLIFOS.md)*
