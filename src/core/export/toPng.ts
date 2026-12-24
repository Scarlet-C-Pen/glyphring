/** Exportación PNG (2K/4K) desacoplada del DOM mediante un Rasterizer inyectable. */
import { prepareSvgForExport } from './toSvg';

export type PngResolution = 2048 | 4096;

export const PNG_RESOLUTIONS: readonly PngResolution[] = [2048, 4096];

/** Adaptador de rasterizado (implementado con Canvas en src/platform/canvasRasterizer.ts). */
export interface Rasterizer<TOut = Uint8Array> {
  rasterize(svg: string, width: number, height: number): Promise<TOut>;
}

export interface PngExportOptions {
  /** Resolución cuadrada en píxeles (2048 o 4096). */
  resolution: PngResolution;
  /** Color explícito opcional para sustituir `currentColor` antes de rasterizar. */
  resolveColor?: string;
}

const fmt = (n: number): string => Number(n.toFixed(3)).toString();

function extractViewBoxWidth(svg: string): number {
  const m = svg.match(/viewBox="([^"]+)"/);
  if (!m?.[1]) return 1000;
  const parts = m[1].trim().split(/[\s,]+/).map(Number);
  const w = parts[2];
  return Number.isFinite(w) && w! > 0 ? w! : 1000;
}

/**
 * Escala el `stroke-width` de `#seal-root` proporcionalmente a `resolution / viewBoxWidth`
 * para que los trazos con `vector-effect="non-scaling-stroke"` mantengan el mismo grosor
 * relativo en 2K y 4K que en el preview.
 */
function scaleRootStrokeWidth(svg: string, ratio: number): string {
  if (Math.abs(ratio - 1) < 1e-6) return svg;
  return svg.replace(
    /(<g\b[^>]*id="seal-root"[^>]*\bstroke-width=")([^"]+)(")/,
    (_m, pre: string, raw: string, post: string) => {
      const val = Number.parseFloat(raw);
      return Number.isFinite(val) ? `${pre}${fmt(val * ratio)}${post}` : `${pre}${raw}${post}`;
    },
  );
}

/** Prepara el SVG con dimensiones explícitas, trazo escalado y filtros activos para rasterizar a PNG. */
export function prepareSvgForPng(svg: string, opts: PngExportOptions): string {
  const { resolution, resolveColor } = opts;
  if (!Number.isFinite(resolution) || resolution < 64 || resolution > 8192) {
    throw new Error(`Resolución PNG inválida: ${String(resolution)}.`);
  }
  const ratio = resolution / extractViewBoxWidth(svg);
  const prepared = prepareSvgForExport(svg, {
    includeFilters: true,
    width: resolution,
    height: resolution,
    standalone: false,
    ...(resolveColor ? { resolveColor } : {}),
  });
  return scaleRootStrokeWidth(prepared, ratio);
}

/** Orquesta la exportación PNG transparente delegando el dibujo al Rasterizer inyectado. */
export function exportToPng<TOut>(
  svg: string,
  opts: PngExportOptions,
  rasterizer: Rasterizer<TOut>,
): Promise<TOut> {
  const prepared = prepareSvgForPng(svg, opts);
  return rasterizer.rasterize(prepared, opts.resolution, opts.resolution);
}
