/** Sanitización de SVGs: lista blanca de etiquetas/atributos y resolución de style inline. */
import type { XmlElement } from './xml';

export const GRAPHIC_TAGS = new Set([
  'path',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'rect',
]);

const ALLOWED_TAGS = new Set(['svg', 'g', ...GRAPHIC_TAGS]);

const ALLOWED_ATTRS = new Set([
  'viewBox',
  'width',
  'height',
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'transform',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'fill-rule',
  'clip-rule',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'vector-effect',
]);

const STYLE_PROPS = new Set([
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'fill-rule',
  'clip-rule',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'display',
  'visibility',
]);

/** Extrae propiedades CSS permitidas de un atributo `style="..."`. */
export function parseInlineStyle(style: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const decl of style.split(';')) {
    const idx = decl.indexOf(':');
    if (idx < 0) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).replace(/!important/gi, '').trim();
    if (STYLE_PROPS.has(prop) && val.length > 0) out[prop] = val;
  }
  return out;
}

/** Elimina prefijo de namespace sólo en el tag (p. ej. "svg:path" → "path"). */
function localTag(tag: string): string {
  const idx = tag.indexOf(':');
  return (idx >= 0 ? tag.slice(idx + 1) : tag).toLowerCase();
}

/** Indica si un valor de color representa pintura visible (no none/transparent). */
export function isPainted(val: string | undefined): boolean {
  if (!val) return false;
  const v = val.trim().toLowerCase();
  return v !== '' && v !== 'none' && v !== 'transparent';
}

/** Limpia recursivamente un árbol SVG conservando sólo elementos y atributos seguros. */
export function sanitizeElement(el: XmlElement): XmlElement | null {
  const tag = localTag(el.tag);
  if (!ALLOWED_TAGS.has(tag)) return null;

  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(el.attrs)) {
    if (k.includes(':') || k.toLowerCase().startsWith('on')) continue;
    if (ALLOWED_ATTRS.has(k)) attrs[k] = v.trim();
  }

  if (el.attrs.style) {
    const styleMap = parseInlineStyle(el.attrs.style);
    if (styleMap.display === 'none' || styleMap.visibility === 'hidden') return null;
    for (const [k, v] of Object.entries(styleMap)) {
      if (ALLOWED_ATTRS.has(k)) attrs[k] = v;
    }
  }

  const children = el.children
    .map(sanitizeElement)
    .filter((c): c is XmlElement => c !== null);

  if (tag === 'g' && children.length === 0) return null;
  return { tag, attrs, children };
}
