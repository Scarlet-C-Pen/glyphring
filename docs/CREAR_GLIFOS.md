# Cómo crear glifos, paquetes y reglas en GlyphRing

Esta guía cubre todo lo necesario para preparar tus propios glifos en Inkscape o Adobe Illustrator sin fallos al importarlos, entender el formato `.json` de paquetes (`GlyphPack`) y escribir reglas semánticas.

---

## 1. Diferencia clave: `stroke` (trazo) vs `fill` (relleno)

Cada glifo en GlyphRing pertenece a uno de dos tipos (`kind`):

| Tipo | Cómo se dibuja | Cómo lo normaliza GlyphRing | Cómo se ajusta en el editor |
| :--- | :--- | :--- | :--- |
| **`stroke`** (trazo) | Líneas y contornos abiertos o cerrados **sin relleno** (`fill="none"`). | Elimina `stroke-width`, fuerza `stroke="currentColor"`, `fill="none"`, extremos redondeados (`round`) y añade `vector-effect="non-scaling-stroke"` a cada forma. | Con el slider **Grosor de trazo (stroke)**: todos los glifos de trazo y los aros del sello comparten el mismo grosor exacto aunque un glifo sea más pequeño en un compuesto o anillo interior. |
| **`fill`** (relleno) | Siluetas sólidas **sin trazo** (`stroke="none"`). | Reescribe `fill` a `currentColor` y envuelve en `fill="currentColor" stroke="none"`. | Con el slider **Ajuste de relleno (fill)** (`-2` a `+2`), que dilata o erosiona la silueta con `<feMorphology>`. |

### Cómo detecta GlyphRing el tipo automáticamente

Al importar un archivo `.svg`, `normalizeSvg` (`src/core/svg/normalizer.ts`) recorre todas las formas gráficas y cuenta cuántas son trazo puro (`stroke` visible y `fill` vacío/`none`) frente a cuántas tienen `fill` visible:

- Si hay al menos un trazo puro y `strokes >= fills` → se clasifica como **`stroke`**.
- En caso contrario → se clasifica como **`fill`**.

> [!WARNING]
> **Trampa clásica de SVG:** si una forma no declara explícitamente `fill="none"`, el estándar SVG asume `fill="black"` (relleno negro). Si dibujas líneas para un glifo `stroke`, asegúrate de quitar el relleno en tu editor vectorial antes de exportar.

**Regla de oro:** no mezcles partes con `stroke` y partes con `fill` dentro del mismo glifo. Si quieres trazos de grosor variable o caligráficos, conviértelos todos a contornos/relleno sólido para que el glifo entre limpio como `fill`.

---

## 2. Qué conserva y qué elimina el sanitizador

Al importar un SVG, `src/core/svg/xml.ts` y `src/core/svg/sanitize.ts` limpian el archivo con una lista blanca estricta para que el sello sea seguro, ligero y responda al color global:

- **Etiquetas permitidas:** `svg`, `g`, `path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `rect`.
- **Atributos permitidos:** geometría (`viewBox`, `width`, `height`, `d`, `cx`, `cy`, `r`, `rx`, `ry`, `x`, `y`, `x1`, `y1`, `x2`, `y2`, `points`, `transform`) y pintura básica (`fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `stroke-miterlimit`, `stroke-dasharray`, `stroke-dashoffset`, `fill-rule`, `clip-rule`, `opacity`, `fill-opacity`, `stroke-opacity`, `vector-effect`). También extrae estas propiedades si vienen dentro de `style="..."`.
- **Qué se elimina automáticamente:**
  - Comentarios XML, `<!DOCTYPE>`, `<metadata>`, `<sodipodi:namedview>`, `<title>`, `<desc>`, `<script>` y atributos con prefijo (`inkscape:*`, `sodipodi:*`, `xmlns:*`) o eventos (`onclick`, etc.).
  - Elementos ocultos (`display:none` o `visibility:hidden`) y grupos `<g>` que queden vacíos.
  - **Elementos que NO están en la lista blanca y desaparecen:** `<text>`, `<tspan>`, `<defs>`, `<style>`, `<use>`, `<symbol>`, `<clipPath>`, `<mask>`, `<linearGradient>`, `<radialGradient>`, `<filter>` e `<image>`.
- **Colores:** cualquier color visible (`#000`, `#ff3300`, `white`, `rgb(...)`) se sustituye por `currentColor`.
- **Centrado y escala:** GlyphRing mide el rectángulo real de tu dibujo (`getBBox()` en el navegador, con respaldo matemático en `src/core/svg/bbox.ts`) y lo centra automáticamente en `viewBox="0 0 100 100"` con un margen interior de `6` unidades (área útil `88 × 88`).

---

## 3. Paso a paso para preparar SVGs sin errores

### En Inkscape

1. **Lienzo:** usa un documento cuadrado (por ejemplo `100 × 100 px`) como referencia visual, aunque el normalizador reescalará y centrará tu dibujo automáticamente.
2. **Dibuja en un solo modo:**
   - **Si será `stroke`:** selecciona tus trazos y en *Relleno y borde* pon **Relleno → Sin pintura** (`×`) y activa un **Color de trazo** sólido.
   - **Si será `fill`:** activa **Relleno → Color uniforme**, pon **Color de trazo → Sin pintura** (`×`). Si usaste pinceles o trazos de grosor variable, conviértelos con *Trayecto → Trazo a trayecto*.
3. **Convierte texto y recorta huecos de verdad:**
   - Si tu glifo incluye letras, conviértelas con *Trayecto → Objeto a trayecto* (`Ctrl+Mayús+C`).
   - Si tu glifo `fill` tiene agujeros (como un ojo o un rombo hueco), **no pongas formas blancas encima** (el blanco también se convertirá en `currentColor` y tapará el hueco). Usa *Trayecto → Diferencia* o *Trayecto → Combinar* (`fill-rule="evenodd"`).
4. **Evita funciones no soportadas:** nada de máscaras, recortes (*clip*), degradados, filtros de desenfoque ni capas ocultas.
5. **Guarda el archivo:** *Archivo → Guardar como… →* **SVG plano (`.svg`)**. (El SVG estándar de Inkscape también funciona porque el sanitizador limpia sus metadatos, pero *SVG plano* es más limpio).
6. **Nombra el archivo con el token deseado:** por ejemplo `Sol.svg` o `Vek.svg`.

### En Adobe Illustrator

1. **Dibuja en un solo modo:** solo trazo sin relleno (`stroke`) o solo relleno sin trazo (`fill`).
2. **Expande elementos especiales:**
   - Textos: *Texto → Crear contornos*.
   - Pinceles artísticos o perfiles de anchura variable: *Objeto → Expandir apariencia* (el glifo quedará como `fill`).
   - Huecos en siluetas `fill`: usa *Buscatrazos → Menos frente* o *Objeto → Trazado compuesto → Crear* (nunca formas blancas para tapar).
3. **Sin máscaras ni efectos:** evita máscaras de recorte, degradados, sombras o efectos rasterizados.
4. **Exportación crítica (CSS):** ve a *Archivo → Exportar → Exportar como… → SVG* y en **Estilo CSS** selecciona **Atributos de presentación** (*Presentation Attributes*) o *Atributos de estilo*.
   > [!IMPORTANT]
   > **Nunca uses "CSS interno" en Illustrator.** Esa opción genera un bloque `<style>` con clases `.cls-1`, que el sanitizador elimina por seguridad. Sin esas clases, todos tus trazos perderán `fill: none` y se importarán como bloques sólidos.
5. **Importa en GlyphRing:** arrastra uno o varios `.svg` a la zona **«Importar glifos .SVG»** del panel izquierdo.

### Nombres de token y errores comunes

- **Nombre de archivo → token:** al importar, GlyphRing limpia el nombre del archivo (`tokenFromFilename` en `src/stores/libraryHelpers.ts`): quita `.svg`, cambia espacios y guiones `-` por guion bajo `_` (porque `-` se usa para compuestos en el cántico) y, si el token ya existe, añade un número (`Sol2`, `Sol3`). Siempre puedes editar el token luego pulsando `✎` en la tarjeta del glifo.
- **«SVG vacío: no contiene formas dibujables» / «no contiene elementos gráficos permitidos»:** el archivo solo tenía `<text>`, `<image>`, `<use>` o capas con `display:none`.
- **Un glifo de líneas aparece como una mancha rellena:** faltó `fill="none"` o se exportó desde Illustrator con CSS interno (`<style>`).
- **Los huecos internos desaparecieron:** estaban hechos con formas blancas en vez de un trazado compuesto (`Diferencia` / `Menos frente`).

---

## 4. Formato de paquete `GlyphPack` (`.json`)

Puedes guardar o compartir toda tu biblioteca (glifos, categorías y reglas) con los botones **Exportar .json** e **Importar .json** del panel izquierdo.

El archivo es un JSON con esquema `glyphring-pack` versión `1` (validado por `src/core/storage/packIO.ts` y `src/core/storage/packValidate.ts`). Aquí tienes un ejemplo real basado en [`public/demo-pack.json`](../public/demo-pack.json):

```json
{
  "format": "glyphring-pack",
  "version": 1,
  "meta": {
    "name": "Grimorio de Demostración (12 glifos)",
    "author": "GlyphRing",
    "description": "Paquete rúnico geométrico de prueba mezclando glifos de trazo (stroke) y relleno (fill)."
  },
  "categories": [
    { "id": "sujeto", "label": "Sujeto", "color": "#38bdf8" },
    { "id": "verbo", "label": "Verbo", "color": "#f472b6" },
    { "id": "concepto", "label": "Concepto", "color": "#a78bfa" },
    { "id": "negacion", "label": "Negación", "color": "#f87171" }
  ],
  "rules": [
    {
      "id": "rule-neg-sujeto",
      "enabled": true,
      "description": "Negación antes de sujeto → púas invertidas en el anillo exterior",
      "when": { "category": "negacion", "next": { "category": "sujeto" } },
      "then": { "target": "ring:outer", "modifier": "inverted-spikes" }
    },
    {
      "id": "rule-neg-verbo",
      "enabled": true,
      "description": "Negación antes de verbo → trazo diagonal sobre el nodo siguiente",
      "when": { "category": "negacion", "next": { "category": "verbo" } },
      "then": { "target": "next", "modifier": "diagonal-slash" }
    }
  ],
  "glyphs": [
    {
      "id": "demo-vek",
      "token": "Vek",
      "name": "Espíritu",
      "category": "sujeto",
      "kind": "stroke",
      "body": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M50 12 L84 78 L16 78 Z M50 32 L50 78\" vector-effect=\"non-scaling-stroke\"/></g>"
    },
    {
      "id": "demo-sol",
      "token": "Sol",
      "name": "Fuego",
      "category": "concepto",
      "kind": "fill",
      "body": "<g fill=\"currentColor\" stroke=\"none\"><polygon points=\"50,10 62,38 90,50 62,62 50,90 38,62 10,50 38,38\"/></g>"
    }
  ]
}
```

### Campos obligatorios y comportamiento al importar

- **`format`**: debe ser exactamente `"glyphring-pack"`.
- **`version`**: debe ser exactamente `1`.
- **`meta`** *(opcional)*: `name`, `author`, `description`, `createdAt`.
- **`categories`**: cada entrada requiere `id` (clave interna usada por glifos y reglas) y `label` (texto visible); `color` es opcional en formato hex (por ejemplo `"#38bdf8"`).
- **`glyphs`**: cada glifo requiere `id`, `token` (sin espacios), `name`, `kind` (`"stroke"` o `"fill"`) y `body` (fragmento SVG normalizado a `0 0 100 100`). `category` es opcional y debe coincidir con el `id` de una categoría.
- **`rules`**: lista de reglas semánticas (detalladas en la sección siguiente).

Al importar un `.json` puedes elegir el modo:
- **Fusionar (`merge`):** conserva tu biblioteca actual y agrega los glifos cuyo `token` no exista aún (sin distinguir mayúsculas; los repetidos se omiten), más las categorías y reglas con `id` nuevo.
- **Reemplazar (`replace`):** sustituye por completo glifos, categorías y reglas con los del paquete importado.

---

## 5. Categorías y reglas semánticas

### Categorías

Las categorías agrupan glifos por su papel gramatical o mágico (`sujeto`, `verbo`, `negacion`, `concepto`, `conector`, o las que tú inventes).

Para crear y asignar categorías desde la app:
1. En la pestaña **Glifos**, pulsa el botón `✎` de cualquier glifo para abrir **Editar glifo**.
2. Escribe un nombre en **«Nueva categoría...»** y pulsa **+ Crear** (genera su `id` en minúsculas cambiando espacios por guiones, y la asigna al glifo seleccionado).
3. Luego podrás seleccionarla en el desplegable **Categoría** de cualquier otro glifo.

### Cómo funcionan las reglas semánticas

Cada regla evalúa los nodos del cántico uno por uno (`src/core/parser/rulesEngine.ts`). Si se cumple la condición `when`, aplica la acción `then`:

```json
{
  "id": "rule-ejemplo",
  "enabled": true,
  "description": "Texto descriptivo opcional",
  "when": {
    "category": "negacion",
    "next": { "category": "verbo" },
    "prev": { "category": "conector" },
    "matchAny": false
  },
  "then": {
    "target": "next",
    "modifier": "diagonal-slash"
  }
}
```

#### Condición (`when`)

| Campo | Obligatorio | Qué evalúa |
| :--- | :--- | :--- |
| `category` | Sí | El nodo actual debe pertenecer a esta categoría (`id`). |
| `next` | No | `{ "category": "..." }` — el nodo inmediatamente posterior debe tener esa categoría. |
| `prev` | No | `{ "category": "..." }` — el nodo inmediatamente anterior debe tener esa categoría. |
| `matchAny` | No (`false`) | En compuestos como `Vek-Sol`, con `false` solo cuenta la categoría de la cabeza (`Vek`, el primer glifo). Con `true` basta con que **cualquier parte** del compuesto tenga la categoría. |

#### Acción (`then`)

El campo `target` define **dónde** se dibuja el modificador y determina qué modificadores están disponibles:

**1. Modificadores de nodo** (`target`: `"self"`, `"next"` o `"prev"`):
- `diagonal-slash` — Trazo diagonal cruzando cada glifo del nodo.
- `halo` — Círculo punteado rodeando cada glifo del nodo.
- `underline-arc` — Arco curvo bajo cada glifo siguiendo su rotación.

**2. Modificadores de anillo** (`target`: `"ring:outer"` para el anillo exterior, o `"ring:current"` para el anillo donde cayó el nodo):
- `inverted-spikes` — Púas apuntando hacia adentro del anillo.
- `spikes` — Púas apuntando hacia afuera del anillo.
- `runic-ticks` — Marcas radiales rúnicas alrededor del anillo.
- `dashed` — Aro exterior adicional en línea punteada.

### Ejemplo práctico con un cántico real

Con las reglas del paquete de demostración y el cántico:

```text
Zek Vek-Sol Ka Lum-Krik
```

1. `Zek` (`negacion`) va seguido de `Vek-Sol` (cabeza `Vek`, categoría `sujeto`) → se dispara `rule-neg-sujeto` y añade **`inverted-spikes`** en **`ring:outer`**.
2. `Ka` (`negacion`) va seguido de `Lum-Krik` (cabeza `Lum`, categoría `verbo`) → se dispara `rule-neg-verbo` y dibuja **`diagonal-slash`** sobre el nodo siguiente (`Lum-Krik`).

### Crear o editar reglas en la UI y en JSON

- **Desde la interfaz:** abre la pestaña **Reglas** en el panel izquierdo (`RuleList.svelte`). El formulario **«Nueva regla contextual»** permite elegir categoría actual, categoría siguiente opcional (`next`), objetivo (`target`) y modificador (`modifier`). Desde la lista puedes activar/desactivar cada regla con su casilla o eliminarla con `✕`.
- **Reglas avanzadas (`prev` o `matchAny: true`):** el formulario rápido cubre las condiciones `category` + `next`. Si necesitas usar `prev` o `matchAny: true`, exporta tu paquete con **Exportar .json**, añade esos campos en el bloque `rules` con cualquier editor de texto y vuelve a importarlo en modo **Reemplazar**.

---

*Ver también: [README.md](../README.md) · [ARQUITECTURA.md](./ARQUITECTURA.md)*
