import type { LayoutConfig, RingSpec } from '../types/layout';
import { neighborChord } from './geometry';

/** Margen que deja aire entre glifos vecinos (85 % del espacio disponible). */
export const SLOT_FILL = 0.85;
/** Fracción de la separación entre anillos usable por compuestos radiales. */
export const BAND_FILL = 0.9;
/** Fracción del viewBox reservada hasta el aro exterior (deja margen para púas y filtros). */
export const OUTER_EDGE_RATIO = 0.468;
/** Factor usado por borders.ts para calcular el radio del aro exterior (`r + band * 0.52`). */
const BORDER_HALF_BAND = 0.52;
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

function slotSize(radius: number, nodeCount: number, band: number, cfg: LayoutConfig): number {
  return Math.min(cfg.glyphSize, neighborChord(radius, nodeCount) * SLOT_FILL, band * SLOT_FILL);
}

type Draft = Omit<RingSpec, 'slotSize' | 'band'>;

/** Calcula radio, banda y tamaño de celda para un sello de 1 solo anillo sin recortar el viewBox. */
function finalizeSingleRing(d: Draft, gap: number, cfg: LayoutConfig): RingSpec {
  const maxOuterEdge = cfg.size * OUTER_EDGE_RATIO;
  const maxGlyph = Math.min(cfg.glyphSize, neighborChord(d.radius, d.nodeCount) * SLOT_FILL);
  const desiredBand = Math.max(gap * BAND_FILL, maxGlyph / SLOT_FILL);
  const radius = Math.max(
    cfg.minRadius,
    Math.min(d.radius, maxOuterEdge - desiredBand * BORDER_HALF_BAND),
  );
  const maxBandOut = Math.max(0, (maxOuterEdge - radius) / BORDER_HALF_BAND);
  const maxBandIn = radius > 0 ? radius * 1.7 : maxOuterEdge * 2;
  const band = Math.min(desiredBand, maxBandOut, maxBandIn);
  return { ...d, radius, band, slotSize: slotSize(radius, d.nodeCount, band, cfg) };
}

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

  if (drafts.length === 1) return [finalizeSingleRing(drafts[0]!, gap, cfg)];

  const maxOuterEdge = cfg.size * OUTER_EDGE_RATIO;
  return drafts.map((d) => {
    const maxBandOut = d.index === 0 ? Math.max(0, (maxOuterEdge - d.radius) / BORDER_HALF_BAND) : Infinity;
    const band = Math.min(gap * BAND_FILL, maxBandOut);
    return { ...d, band, slotSize: slotSize(d.radius, d.nodeCount, band, cfg) };
  });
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
