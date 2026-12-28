<div align="center">
  <img src="./public/favicon.svg" alt="GlyphRing Logo" width="128" />
  <h1>GlyphRing</h1>
  <p>
    <strong>Generador modular de círculos y sellos mágicos a partir de glifos SVG propios.</strong><br />
    100 % offline, <em>local-first</em> y sin servidores.
  </p>
  <p>
    <a href="https://scarlet-c-pen.github.io/glyphring/"><strong>✦ Abrir GlyphRing en el navegador (sin instalar nada) ✦</strong></a>
  </p>
</div>

---

## 🌐 Úsalo directamente en el navegador

Puedes abrir la versión en vivo en GitHub Pages sin instalar nada:

👉 **[https://scarlet-c-pen.github.io/glyphring/](https://scarlet-c-pen.github.io/glyphring/)**

Aunque se carga desde la web, **GlyphRing funciona 100 % en local**: todos tus glifos, categorías, reglas y paquetes se guardan únicamente en la base de datos IndexedDB de tu navegador (`glyphring-db`). No hay cuentas, ni nube, ni envío de archivos a servidores externos.

> [!IMPORTANT]
> **Compatibilidad de pantalla:** GlyphRing está diseñado **únicamente para PC / pantallas de escritorio**. Su espacio de trabajo de tres paneles (biblioteca, lienzo con zoom/arrastre e inspector) no está pensado ni optimizado para teléfonos móviles ni tablets pequeñas.

---

## ✨ Características principales

- **Cánticos y nodos compuestos:** escribe tokens separados por espacios para repartir glifos alrededor del círculo y únelos con guion (`-`) para formar compuestos (por ejemplo `Vek-Sol-San`). El motor reparte automáticamente en anillos concéntricos interiores cuando superas el límite por anillo, permite ajustar el **Radio base** y **Tamaño de glifo** (hasta `220px` con encuadre seguro en sellos de 1 anillo) y soporta 3 disposiciones para compuestos: **Radial** (borde → centro o centro → borde), **Racimo** (`cluster`) y **Arco** (`arc`).
- **Filtros procedurales en tiempo real:** 4 estéticas SVG configurables con parámetros propios y semilla reproducible:
  - **Limpio** (`clean`): vector puro y nítido.
  - **Tiza** (`chalk`): bordes rotos y grano poroso (rugosidad, grano y semilla).
  - **Sangre** (`blood`): acumulación líquida, brillo húmedo y escurrimientos anclados a los glifos (viscosidad, brillo, cantidad de escurrimientos, tono carmesí y semilla).
  - **Energía** (`glow`): doble halo luminoso tipo neón con color e intensidad ajustables.
- **Reglas semánticas contextuales:** asigna categorías a tus glifos (como `sujeto`, `verbo`, `negacion`) y define reglas automáticas que añaden marcas visuales sobre nodos (`diagonal-slash`, `halo`, `underline-arc`) o sobre los anillos (`inverted-spikes`, `spikes`, `runic-ticks`, `dashed`) según el orden del cántico.
- **Biblioteca SVG y paquetes portables (`.json`):** arrastra archivos `.svg` en lote (se sanitizan, centran en `viewBox="0 0 100 100"`, convierten a `currentColor` y se clasifican automáticamente como `stroke` o `fill`). Exporta e importa bibliotecas completas en formato `glyphring-pack` (`.json`) en modo **Fusionar** o **Reemplazar**.
- **Exportación lista para producción:**
  - **SVG limpio** (sin filtros procedurales, ideal para editar en Inkscape o importar a Blender).
  - **SVG con filtro** (conservando `<defs>` y textura activa).
  - **PNG 2K (2048×2048)** y **PNG 4K (4096×4096)** con **fondo transparente** y escalado automático del grosor de trazo.

---

## 🚀 Inicio rápido (desarrollo local)

Requisitos: **Node.js 22+** y **npm**.

```bash
npm install
npm run dev
```

Abre la URL local que muestra Vite (por defecto `http://localhost:5173`). Para compilar la versión de producción en `dist/`:

```bash
npm run build
```

### Probarlo al instante

Al abrir la app por primera vez ya carga un conjunto inicial y un cántico de ejemplo. Si vaciaste tu biblioteca o quieres restaurar el paquete completo de demostración ([`public/demo-pack.json`](./public/demo-pack.json)), pulsa el botón **`✦ Cargar demo-pack.json (12 glifos)`** en la parte inferior del panel izquierdo.

- **Clic** sobre un glifo en la biblioteca: lo añade al cántico separado por espacio.
- **Shift + clic**: lo une al nodo anterior con guion (`-`) para formar un compuesto.
- **Rueda del ratón y arrastrar** en el lienzo central: zoom y paneo libre.

### Comandos útiles de verificación

| Comando | Qué hace |
| :--- | :--- |
| `npm test` | Ejecuta la suite de pruebas del motor en Node (`vitest run`). |
| `npm run check` | Valida tipos de la app (`svelte-check`) y el aislamiento puro del core (`tsc -p tsconfig.core.json`). |
| `npm run check:lines` | Comprueba las 3 leyes de arquitectura (límite de líneas, core puro y aislamiento de componentes). |

---

## 📚 Documentación

- **[Guía para crear glifos, paquetes y reglas (`docs/CREAR_GLIFOS.md`)](./docs/CREAR_GLIFOS.md)** — Cómo preparar SVGs en Inkscape o Illustrator sin errores al importar, diferencia entre `stroke` y `fill`, formato `GlyphPack` (`.json`) y creación de reglas semánticas.
- **[Arquitectura y guía para modificar el proyecto (`docs/ARQUITECTURA.md`)](./docs/ARQUITECTURA.md)** — Las 3 capas del código, reglas estrictas del repositorio, diagrama del flujo de datos y mapa exacto de dónde tocar para añadir filtros, modificadores o cambios de layout y exportación.

---

## 📄 Licencia

El código fuente de GlyphRing está publicado bajo la licencia **[GNU AGPLv3](./LICENSE)**.

> **Aclaración importante sobre tus creaciones:** el copyleft de la licencia GNU AGPLv3 aplica **únicamente al código fuente de la aplicación** (y a modificaciones o despliegues derivados de esta herramienta). **No aplica a los círculos, sellos ni archivos SVG/PNG que generes con GlyphRing**: todo lo que exportes es **100 % tuyo y libre para uso personal o comercial**, sin obligación de atribución ni de compartir tu obra bajo AGPLv3.
