/** Preparación de SVG limpio y autocontenido para descarga / edición vectorial (Inkscape/Blender). */

export interface SvgExportOptions {
  /** Conserva los filtros procedurales activos (por defecto true). */
  includeFilters?: boolean;
  /** Si se indica, sustituye `currentColor` por un color fijo (p. ej. "#e4e4e7"). */
  resolveColor?: string;
  /** Dimensiones explícitas en píxeles (opcional). */
  width?: number;
  height?: number;
  /** Antepone la cabecera XML `<?xml version="1.0" encoding="UTF-8"?>` (por defecto true). */
  standalone?: boolean;
}

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>\n';

function injectDimensions(svg: string, width?: number, height?: number): string {
  if (!width && !height) return svg;
  return svg.replace(/<svg\b([^>]*)>/, (_match, rawAttrs: string) => {
    let attrs = rawAttrs.replace(/\s+(?:width|height)="[^"]*"/g, '');
    if (width) attrs += ` width="${Math.round(width)}"`;
    if (height) attrs += ` height="${Math.round(height)}"`;
    return `<svg${attrs}>`;
  });
}

function stripProceduralFilters(svg: string): string {
  return svg
    .replace(/<filter id="filter-[^"]*"[\s\S]*?<\/filter>/g, '')
    .replace(/<defs><\/defs>/g, '')
    .replace(/\s+filter="url\(#filter-[^"]*\)"/g, '')
    .replace(/<g data-layer="filter-overlay">[\s\S]*?<\/g>/g, '');
}

/** Genera un string SVG autocontenido listo para guardar como `.svg`. */
export function prepareSvgForExport(svg: string, opts: SvgExportOptions = {}): string {
  let out = svg.trim();
  if (opts.includeFilters === false) out = stripProceduralFilters(out);
  if (opts.resolveColor) out = out.replace(/currentColor/g, opts.resolveColor);
  out = injectDimensions(out, opts.width, opts.height);
  return opts.standalone === false ? out : `${XML_HEADER}${out}`;
}
