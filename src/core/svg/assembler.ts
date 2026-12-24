/** Ensamblador SVG puro: layout + AST + biblioteca + estilo/filtro → string SVG completo. */
import type { SealAST } from '../types/ast';
import type { Glyph } from '../types/glyph';
import type { Placement, SealLayout } from '../types/layout';
import { escapeAttr } from './xml';
import { renderBaseRings, renderRingModifier, type BorderStyle } from './borders';
import { renderNodeModifier, renderUnknownGlyph } from './nodeMarks';

export interface SvgRenderStyle {
  /** Color principal del sello (inyectado como `color` para `currentColor`). */
  color: string;
  /** Grosor global para glifos de trazo y aros (en unidades px / non-scaling-stroke). */
  strokeWidth: number;
  /** Ajuste fino de grosor para glifos de relleno (>0 dilata, <0 erosiona, 0 = desactivado). */
  fillWeight: number;
  /** Estilo de los aros base del sello. */
  borderStyle: BorderStyle;
  /** Color de fondo opcional (por defecto transparente). */
  background?: string;
}

/** Contrato desacoplado para conectar filtros procedurales (`core/filters/`). */
export interface FilterPayload {
  defs?: string;
  rootFilter?: string;
  rootAttrs?: Record<string, string>;
  overlay?: string;
}

export const DEFAULT_RENDER_STYLE: Readonly<SvgRenderStyle> = {
  color: '#e4e4e7',
  strokeWidth: 2.5,
  fillWeight: 0,
  borderStyle: 'double',
};

const f = (n: number): string => Number(n.toFixed(3)).toString();
const FILL_WEIGHT_ID = 'glyph-fill-weight';

function buildFillWeightDef(weight: number): string {
  if (weight === 0) return '';
  const op = weight > 0 ? 'dilate' : 'erode';
  const radius = f(Math.min(6, Math.abs(weight)));
  return `<filter id="${FILL_WEIGHT_ID}" x="-20%" y="-20%" width="140%" height="140%"><feMorphology operator="${op}" radius="${radius}"/></filter>`;
}

function renderPlacement(p: Placement, glyph: Glyph | undefined, hasFillWeight: boolean): string {
  const scale = p.size / 100;
  const rot = p.rotation !== 0 ? ` rotate(${f(p.rotation)})` : '';
  const tf = `translate(${f(p.x)} ${f(p.y)})${rot} scale(${f(scale)}) translate(-50 -50)`;
  const fillFilter = glyph?.kind === 'fill' && hasFillWeight ? ` filter="url(#${FILL_WEIGHT_ID})"` : '';
  const body = glyph ? glyph.body : renderUnknownGlyph();
  return `<g data-node="${p.nodeIndex}" data-part="${p.partIndex}" data-token="${escapeAttr(p.token)}" transform="${tf}"${fillFilter}>${body}</g>`;
}

/** Construye el documento SVG final listo para vista previa o exportación. */
export function assembleSeal(
  layout: SealLayout,
  ast: SealAST,
  glyphs: readonly Glyph[],
  partialStyle: Partial<SvgRenderStyle> = {},
  filter?: FilterPayload,
): string {
  const style: SvgRenderStyle = { ...DEFAULT_RENDER_STYLE, ...partialStyle };
  const glyphMap = new Map(glyphs.map((g) => [g.id, g]));
  const hasFillWeight = style.fillWeight !== 0;

  const defsContent = [filter?.defs ?? '', buildFillWeightDef(style.fillWeight)].filter(Boolean).join('');
  const defs = defsContent ? `<defs>${defsContent}</defs>` : '';

  const baseRings = renderBaseRings(
    layout.rings,
    layout.center,
    style.borderStyle,
    layout.config.showGuides,
    layout.config.showInnerRings,
  );
  const ringMods = layout.ringModifiers
    .map((m) => {
      const ring = layout.rings[m.ringIndex];
      return ring ? renderRingModifier(m.kind, ring, layout.center) : '';
    })
    .filter(Boolean)
    .join('');

  const glyphLayer = layout.placements
    .map((p) => renderPlacement(p, p.glyphId ? glyphMap.get(p.glyphId) : undefined, hasFillWeight))
    .join('');

  const nodeMods = layout.anchors
    .flatMap((anchor) => {
      const node = ast.nodes[anchor.nodeIndex];
      if (!node || node.modifiers.length === 0) return [];
      const parts = layout.placements.filter((p) => p.nodeIndex === anchor.nodeIndex);
      return node.modifiers.map((m) => renderNodeModifier(m.kind, anchor, parts));
    })
    .filter(Boolean)
    .join('');

  const rootAttrs: Record<string, string> = {
    id: 'seal-root',
    color: style.color,
    'stroke-width': f(style.strokeWidth),
    ...(filter?.rootFilter ? { filter: filter.rootFilter } : {}),
    ...(filter?.rootAttrs ?? {}),
  };
  const rootAttrStr = Object.entries(rootAttrs)
    .map(([k, v]) => ` ${k}="${escapeAttr(v)}"`)
    .join('');

  const size = f(layout.config.size);
  const bg = style.background
    ? `<rect width="${size}" height="${size}" fill="${escapeAttr(style.background)}"/>`
    : '';
  const overlay = filter?.overlay ? `<g data-layer="filter-overlay">${filter.overlay}</g>` : '';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">`,
    defs,
    bg,
    `<g${rootAttrStr}>`,
    baseRings,
    ringMods ? `<g data-layer="ring-modifiers">${ringMods}</g>` : '',
    `<g data-layer="glyphs">${glyphLayer}</g>`,
    nodeMods ? `<g data-layer="node-modifiers">${nodeMods}</g>` : '',
    overlay,
    '</g></svg>',
  ].join('');
}
