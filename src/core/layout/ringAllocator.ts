import type { LayoutConfig, RingSpec } from '../types/layout';
import { neighborChord } from './geometry';

/** Margen que deja aire entre glifos vecinos (85 % del espacio disponible). */
export const SLOT_FILL = 0.85;
/** Fracción de la separación entre anillos usable por compuestos radiales. */
export const BAND_FILL = 0.9;
/** La separación entre anillos se comprime como mucho hasta esta fracción del glifo. */
const MIN_GAP_FACTOR = 0.35;
const GAP_SHRINK = 0.9;

/**
 * Capacidad de un anillo. El exterior admite `maxPerRing`; los interiores, una cantidad
 * proporcional a su circunferencia (misma separación lineal), con un mínimo de 3.
 */
export function ringCapacity(index: number, radius: number, cfg: LayoutConfig): number {
  if (index === 0) return cfg.maxPerRing;
  return Math.max(3, Math.floor((cfg.maxPerRing * radius) / cfg.outerRadius));
}

function slotSize(radius: number, nodeCount: number, gap: number, cfg: LayoutConfig): number {
  return Math.min(cfg.glyphSize, neighborChord(radius, nodeCount) * SLOT_FILL, gap * SLOT_FILL);
}

type Draft = Omit<RingSpec, 'slotSize' | 'band'>;

/** Intenta repartir con una separación fija; null si los anillos bajan del radio mínimo. */
function tryAllocate(n: number, cfg: LayoutConfig, gap: number, force: boolean): RingSpec[] | null {
  const drafts: Draft[] = [];
  let start = 0;

  while (start < n) {
    const index = drafts.length;
    const radius = cfg.outerRadius - index * gap;
    const last = drafts[drafts.length - 1];
    if (radius < cfg.minRadius && last) {
      if (!force) return null;
      last.nodeCount += n - start; // último recurso: se densifica el anillo más interior
      break;
    }
    const capacity = ringCapacity(index, radius, cfg);
    const nodeCount = Math.min(capacity, n - start);
    drafts.push({ index, radius, capacity, nodeCount, startNode: start });
    start += nodeCount;
  }

  return drafts.map((d) => ({
    ...d,
    slotSize: slotSize(d.radius, d.nodeCount, gap, cfg),
    band: gap * BAND_FILL,
  }));
}

/**
 * Llena primero el anillo exterior y desborda a anillos concéntricos interiores.
 * Si no caben respetando `minRadius`, comprime gradualmente la separación entre anillos
 * (los glifos se reducen en proporción) para que nunca se encimen.
 */
export function allocateRings(nodeCount: number, cfg: LayoutConfig): RingSpec[] {
  if (nodeCount <= 0) return [];
  const minGap = cfg.glyphSize * MIN_GAP_FACTOR;
  for (let gap = cfg.ringGap; gap > minGap; gap *= GAP_SHRINK) {
    const rings = tryAllocate(nodeCount, cfg, gap, false);
    if (rings) return rings;
  }
  return tryAllocate(nodeCount, cfg, Math.min(minGap, cfg.ringGap), true) ?? [];
}

/** Anillo que contiene al nodo dado (o -1). */
export function ringOfNode(nodeIndex: number, rings: readonly RingSpec[]): number {
  const ring = rings.find((r) => nodeIndex >= r.startNode && nodeIndex < r.startNode + r.nodeCount);
  return ring ? ring.index : -1;
}
