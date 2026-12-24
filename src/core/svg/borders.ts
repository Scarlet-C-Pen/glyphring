/** Generación de aros base, guías y modificadores de borde contextuales. */
import type { Point, RingSpec } from '../types/layout';
import { polarToCartesian } from '../layout/geometry';

export type BorderStyle = 'none' | 'single' | 'double' | 'ornate';

export type RingModifierRenderer = (ring: RingSpec, center: Point) => string;

const f = (n: number): string => Number(n.toFixed(2)).toString();

function circle(c: Point, r: number, extra = ''): string {
  return `<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${f(r)}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"${extra}/>`;
}

function buildSpikes(ring: RingSpec, center: Point, inward: boolean): string {
  const baseR = ring.radius + ring.band * 0.52;
  const count = Math.max(12, ring.nodeCount * 3);
  const len = Math.max(10, Math.min(24, ring.band * 0.24));
  const tipR = inward ? Math.max(4, baseR - len) : baseR + len;
  const halfStep = 180 / count;
  const paths: string[] = [];

  for (let i = 0; i < count; i++) {
    const mid = (360 * i) / count - 90;
    const p1 = polarToCartesian(center, baseR, mid - halfStep * 0.45);
    const tip = polarToCartesian(center, tipR, mid);
    const p2 = polarToCartesian(center, baseR, mid + halfStep * 0.45);
    paths.push(`M${f(p1.x)} ${f(p1.y)}L${f(tip.x)} ${f(tip.y)}L${f(p2.x)} ${f(p2.y)}`);
  }
  return `<path d="${paths.join(' ')}" fill="none" stroke="currentColor" stroke-linejoin="miter" vector-effect="non-scaling-stroke"/>`;
}

function buildRunicTicks(ring: RingSpec, center: Point): string {
  const outer = ring.radius + ring.band * 0.54;
  const inner = ring.radius + ring.band * 0.42;
  const count = Math.max(24, ring.nodeCount * 4);
  const segs: string[] = [];

  for (let i = 0; i < count; i++) {
    const a = (360 * i) / count - 90;
    const p1 = polarToCartesian(center, inner, a);
    const p2 = polarToCartesian(center, outer, a);
    segs.push(`M${f(p1.x)} ${f(p1.y)}L${f(p2.x)} ${f(p2.y)}`);
  }
  return `<path d="${segs.join(' ')}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>`;
}

const REGISTRY: Record<string, RingModifierRenderer> = {
  'inverted-spikes': (ring, c) => buildSpikes(ring, c, true),
  spikes: (ring, c) => buildSpikes(ring, c, false),
  'runic-ticks': (ring, c) => buildRunicTicks(ring, c),
  dashed: (ring, c) => circle(c, ring.radius + ring.band * 0.56, ' stroke-dasharray="10 8"'),
};

export const RING_MODIFIER_NAMES = Object.keys(REGISTRY);

/** Renderiza los aros estructurales del sello y las guías opcionales. */
export function renderBaseRings(
  rings: readonly RingSpec[],
  center: Point,
  style: BorderStyle,
  showGuides: boolean,
  showInnerRings = true,
): string {
  if (rings.length === 0) return '';
  const parts: string[] = [];

  if (style !== 'none') {
    const outer = rings[0]!;
    const rOut = outer.radius + outer.band * 0.52;
    const rIn = Math.max(4, outer.radius - outer.band * 0.52);
    parts.push(circle(center, rOut));
    if (showInnerRings && (style === 'double' || style === 'ornate')) parts.push(circle(center, rIn));
    if (style === 'ornate') {
      parts.push(circle(center, rOut + 10, ' opacity="0.65"'));
      parts.push(buildRunicTicks(outer, center));
    }
    if (showInnerRings) {
      for (const r of rings.slice(1)) {
        const innerEdge = r.radius - r.band * 0.52;
        if (innerEdge > 4) parts.push(circle(center, innerEdge, ' opacity="0.7"'));
      }
    }
  }

  if (showGuides) {
    for (const r of rings) {
      parts.push(circle(center, r.radius, ' stroke-dasharray="4 6" opacity="0.35"'));
    }
  }

  return parts.length > 0 ? `<g data-layer="borders">${parts.join('')}</g>` : '';
}

/** Renderiza un modificador de borde contextual sobre un anillo concreto. */
export function renderRingModifier(kind: string, ring: RingSpec, center: Point): string {
  const fn = REGISTRY[kind];
  if (!fn) return '';
  return `<g data-ring-modifier="${kind}" data-ring="${ring.index}">${fn(ring, center)}</g>`;
}
