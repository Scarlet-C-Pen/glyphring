/** Normaliza SVGs importados a viewBox 0 0 100 100, currentColor y detección stroke/fill. */
import type { GlyphKind } from '../types/glyph';
import { parseXml, serializeXml, type XmlElement } from './xml';
import { GRAPHIC_TAGS, isPainted, sanitizeElement } from './sanitize';
import { computeTreeBBox, parseViewBox, type BBox } from './bbox';

export type MeasureFn = (svgBody: string, viewBox: BBox | null) => BBox | null;

export interface NormalizeOptions {
  /** Margen interior en unidades sobre el viewBox 0 0 100 100 (por defecto 6). */
  padding?: number;
  /** Medidor opcional (p. ej. DOM getBBox inyectado desde src/platform/). */
  measure?: MeasureFn;
}

export interface NormalizedGlyph {
  body: string;
  kind: GlyphKind;
  bbox: BBox;
}

interface PaintState {
  fill: string;
  stroke: string;
}

const fmt = (n: number): string => Number(n.toFixed(4)).toString();

function detectKind(elements: readonly XmlElement[], rootPaint: PaintState): GlyphKind {
  let strokes = 0;
  let fills = 0;

  const walk = (el: XmlElement, inherited: PaintState) => {
    const fill = el.attrs.fill ?? inherited.fill;
    const stroke = el.attrs.stroke ?? inherited.stroke;
    if (GRAPHIC_TAGS.has(el.tag)) {
      if (isPainted(stroke) && !isPainted(fill)) strokes++;
      else if (isPainted(fill)) fills++;
      else if (isPainted(stroke)) strokes++;
    }
    for (const c of el.children) walk(c, { fill, stroke });
  };

  for (const el of elements) walk(el, rootPaint);
  return strokes > 0 && strokes >= fills ? 'stroke' : 'fill';
}

function rewriteAttrs(el: XmlElement, kind: GlyphKind): void {
  if (isPainted(el.attrs.fill)) el.attrs.fill = 'currentColor';
  if (isPainted(el.attrs.stroke)) el.attrs.stroke = 'currentColor';

  if (kind === 'stroke') {
    delete el.attrs['stroke-width'];
    if (GRAPHIC_TAGS.has(el.tag)) {
      el.attrs['vector-effect'] = 'non-scaling-stroke';
    }
  }
  for (const c of el.children) rewriteAttrs(c, kind);
}

function fitTransform(bbox: BBox, padding: number): string {
  const target = Math.max(10, 100 - padding * 2);
  const maxDim = Math.max(bbox.width, bbox.height);
  const scale = maxDim > 0 ? target / maxDim : 1;
  const cx = bbox.x + bbox.width / 2;
  const cy = bbox.y + bbox.height / 2;
  const tx = 50 - cx * scale;
  const ty = 50 - cy * scale;
  return `translate(${fmt(tx)} ${fmt(ty)}) scale(${fmt(scale)})`;
}

function fallbackViewBox(svg: XmlElement): BBox {
  const vb = parseViewBox(svg.attrs.viewBox);
  if (vb) return vb;
  const w = Number.parseFloat(svg.attrs.width ?? '');
  const h = Number.parseFloat(svg.attrs.height ?? '');
  if (Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0) {
    return { x: 0, y: 0, width: w, height: h };
  }
  return { x: 0, y: 0, width: 100, height: 100 };
}

/** Limpia, detecta tipo (stroke/fill), centra y normaliza a 0 0 100 100 un archivo SVG. */
export function normalizeSvg(rawSvg: string, options: NormalizeOptions = {}): NormalizedGlyph {
  const parsed = parseXml(rawSvg);
  if (!parsed) throw new Error('SVG inválido: no se encontró ningún elemento XML.');

  const cleanRoot = sanitizeElement(parsed);
  if (!cleanRoot) throw new Error('SVG inválido: no contiene elementos gráficos permitidos.');

  const isSvgRoot = cleanRoot.tag === 'svg';
  const children = isSvgRoot ? cleanRoot.children : [cleanRoot];
  if (children.length === 0) throw new Error('SVG vacío: no contiene formas dibujables.');

  const rootPaint: PaintState = {
    fill: isSvgRoot ? (cleanRoot.attrs.fill ?? 'black') : 'black',
    stroke: isSvgRoot ? (cleanRoot.attrs.stroke ?? 'none') : 'none',
  };

  const kind = detectKind(children, rootPaint);
  for (const child of children) rewriteAttrs(child, kind);

  const rawBody = children.map(serializeXml).join('');
  const vb = isSvgRoot ? parseViewBox(cleanRoot.attrs.viewBox) : null;
  const measured = options.measure?.(rawBody, vb) ?? null;
  const bbox = measured ?? computeTreeBBox(children) ?? (isSvgRoot ? fallbackViewBox(cleanRoot) : { x: 0, y: 0, width: 100, height: 100 });

  const wrapper: XmlElement = {
    tag: 'g',
    attrs: {
      transform: fitTransform(bbox, options.padding ?? 6),
      ...(kind === 'stroke'
        ? { fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }
        : { fill: 'currentColor', stroke: 'none' }),
    },
    children,
  };

  return { body: serializeXml(wrapper), kind, bbox };
}
