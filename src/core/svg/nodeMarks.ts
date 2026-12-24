/** Modificadores visuales sobre nodos individuales y marcador "?" para tokens desconocidos. */
import type { NodeAnchor, Placement } from '../types/layout';

export type NodeModifierRenderer = (anchor: NodeAnchor, parts: readonly Placement[]) => string;

const f = (n: number): string => Number(n.toFixed(2)).toString();

interface TargetBox {
  x: number;
  y: number;
  size: number;
  rot: number;
}

/** Devuelve las cajas reales de cada parte del nodo (o la celda del ancla como fallback). */
function targetsOf(a: NodeAnchor, parts: readonly Placement[]): TargetBox[] {
  if (parts.length === 0) {
    return [{ x: a.x, y: a.y, size: a.slotSize, rot: a.angle + 90 }];
  }
  return parts.map((p) => ({ x: p.x, y: p.y, size: p.size, rot: p.rotation }));
}

const REGISTRY: Record<string, NodeModifierRenderer> = {
  /**
   * Trazo diagonal centrado sobre cada glifo real del nodo (simple o compuesto).
   * Usa proporción 0.56 × 0.38 (~34°) para distinguirse incluso sobre glifos de 45° como Lum.
   */
  'diagonal-slash': (a, parts) =>
    targetsOf(a, parts)
      .map((t) => {
        const dx = t.size * 0.56;
        const dy = t.size * 0.38;
        const tf = `translate(${f(t.x)} ${f(t.y)})${t.rot ? ` rotate(${f(t.rot)})` : ''}`;
        return `<line x1="${f(-dx)}" y1="${f(dy)}" x2="${f(dx)}" y2="${f(-dy)}" stroke="currentColor" stroke-linecap="round" vector-effect="non-scaling-stroke" transform="${tf}"/>`;
      })
      .join(''),

  /** Halo circular rodeando cada glifo real del nodo. */
  halo: (a, parts) =>
    targetsOf(a, parts)
      .map((t) => {
        const r = t.size * 0.56;
        return `<circle cx="${f(t.x)}" cy="${f(t.y)}" r="${f(r)}" fill="none" stroke="currentColor" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`;
      })
      .join(''),

  /** Arco inferior bajo cada glifo real del nodo siguiendo su orientación. */
  'underline-arc': (a, parts) =>
    targetsOf(a, parts)
      .map((t) => {
        const r = t.size * 0.54;
        const x1 = -r * 0.85;
        const x2 = r * 0.85;
        const y = r * 0.62;
        const tf = `translate(${f(t.x)} ${f(t.y)})${t.rot ? ` rotate(${f(t.rot)})` : ''}`;
        return `<path d="M${f(x1)} ${f(y)} Q0 ${f(y + r * 0.42)} ${f(x2)} ${f(y)}" fill="none" stroke="currentColor" stroke-linecap="round" vector-effect="non-scaling-stroke" transform="${tf}"/>`;
      })
      .join(''),
};

export const NODE_MODIFIER_NAMES = Object.keys(REGISTRY);

/** Renderiza un modificador visual ajustado a los placements reales del nodo. */
export function renderNodeModifier(
  kind: string,
  anchor: NodeAnchor,
  parts: readonly Placement[] = [],
): string {
  const fn = REGISTRY[kind];
  if (!fn) return '';
  return `<g data-node-modifier="${kind}" data-node="${anchor.nodeIndex}">${fn(anchor, parts)}</g>`;
}

/** Marcador "?" normalizado a 0 0 100 100 para tokens que no existen en la biblioteca. */
export function renderUnknownGlyph(): string {
  return [
    '<g data-unknown="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">',
    '<circle cx="50" cy="50" r="42" stroke-dasharray="6 5" opacity="0.6" vector-effect="non-scaling-stroke"/>',
    '<path d="M36 37 C36 25 64 25 64 38 C64 47 50 49 50 58" vector-effect="non-scaling-stroke"/>',
    '<circle cx="50" cy="72" r="2.5" fill="currentColor" stroke="none"/>',
    '</g>',
  ].join('');
}
