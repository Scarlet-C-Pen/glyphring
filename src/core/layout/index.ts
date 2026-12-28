import type { RingModifier, SealAST } from '../types/ast';
import type {
  LayoutConfig,
  NodeAnchor,
  Placement,
  Point,
  ResolvedRingModifier,
  RingSpec,
  SealLayout,
} from '../types/layout';
import { resolveLayoutConfig } from './config';
import { angleAt, normalizeAngle, polarToCartesian } from './geometry';
import { allocateRings, ringOfNode } from './ringAllocator';
import { placeCompound } from './compoundLayout';

function anchorsFor(ring: RingSpec, center: Point, cfg: LayoutConfig): NodeAnchor[] {
  const step = 360 / ring.nodeCount;
  return Array.from({ length: ring.nodeCount }, (_, j) => {
    const angle = angleAt(j, ring.nodeCount, cfg.startAngle, cfg.direction);
    return {
      ...polarToCartesian(center, ring.radius, angle),
      nodeIndex: ring.startNode + j,
      ringIndex: ring.index,
      radius: ring.radius,
      angle,
      step,
      slotSize: ring.slotSize,
      band: ring.band,
    };
  });
}

/** Traduce los modificadores de anillo del AST a índices de anillo concretos (sin duplicados). */
export function resolveRingModifiers(
  mods: readonly RingModifier[],
  rings: readonly RingSpec[],
): ResolvedRingModifier[] {
  const out: ResolvedRingModifier[] = [];
  for (const m of mods) {
    const ringIndex = m.scope === 'outer' ? 0 : ringOfNode(m.nodeIndex, rings);
    if (ringIndex < 0 || ringIndex >= rings.length) continue;
    if (out.some((o) => o.ringIndex === ringIndex && o.kind === m.kind)) continue;
    out.push({ ringIndex, kind: m.kind, ruleId: m.ruleId });
  }
  return out;
}

/** AST → layout geométrico completo (anillos, anclas de nodos y colocación de cada glifo). */
export function layoutSeal(ast: SealAST, partial: Partial<LayoutConfig> = {}): SealLayout {
  const config = resolveLayoutConfig(partial);
  const center = { x: config.size / 2, y: config.size / 2 };
  const rings = allocateRings(ast.nodes.length, config);
  const anchors = rings.flatMap((r) => anchorsFor(r, center, config));
  const placements: Placement[] = [];

  for (const anchor of anchors) {
    const node = ast.nodes[anchor.nodeIndex];
    if (!node) continue;
    placeCompound(node.parts.length, anchor, center, config).forEach((slot, partIndex) => {
      const ref = node.parts[partIndex];
      placements.push({
        x: slot.x,
        y: slot.y,
        size: slot.size,
        rotation: config.rotateGlyphs ? normalizeAngle(slot.angle + 90) : 0,
        nodeIndex: anchor.nodeIndex,
        partIndex,
        ringIndex: anchor.ringIndex,
        glyphId: ref?.glyphId ?? null,
        token: ref?.token ?? '',
      });
    });
  }

  return {
    config,
    center,
    rings,
    anchors,
    placements,
    ringModifiers: resolveRingModifiers(ast.ringModifiers, rings),
  };
}

export {
  DEFAULT_LAYOUT,
  GLYPH_SIZE_RANGE,
  MAX_PER_RING_RANGE,
  OUTER_RADIUS_RANGE,
  resolveLayoutConfig,
} from './config';
export { allocateRings, OUTER_EDGE_RATIO, ringOfNode } from './ringAllocator';
export { placeCompound } from './compoundLayout';
export * from './geometry';
