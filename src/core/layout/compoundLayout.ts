import type { LayoutConfig, NodeAnchor, Point } from '../types/layout';
import { chordForStep, directionSign, polarToCartesian, toRad } from './geometry';
import { SLOT_FILL } from './ringAllocator';

/** Posición, tamaño y ángulo de referencia (para orientar) de una parte de un nodo. */
export interface PartSlot extends Point {
  size: number;
  angle: number;
}

/** Fracción del sector angular que ocupan los compuestos en modo arco. */
const ARC_SECTOR_FILL = 0.85;
/** Separación entre partes apiladas de un compuesto. */
const PART_FILL = 0.92;

/** radial: apilados sobre el radio, del borde al centro (inward) o al revés. */
function radial(count: number, a: NodeAnchor, center: Point, cfg: LayoutConfig): PartSlot[] {
  const pitch = a.band / count;
  const fill = count > 1 ? PART_FILL : 1;
  const sign = cfg.radialOrder === 'inward' ? 1 : -1;
  return Array.from({ length: count }, (_, j) => {
    const r = Math.max(0, a.radius + sign * (a.band / 2 - (j + 0.5) * pitch));
    const size = Math.min(a.slotSize, pitch * fill, chordForStep(r, a.step) * SLOT_FILL);
    return { ...polarToCartesian(center, r, a.angle), size, angle: a.angle };
  });
}

/** cluster: mini-anillo satélite inscrito en la celda del nodo; la 1.ª parte apunta afuera. */
function cluster(count: number, a: NodeAnchor, cfg: LayoutConfig): PartSlot[] {
  const d = a.slotSize;
  if (count === 1) return [{ x: a.x, y: a.y, size: d, angle: a.angle }];
  const s = Math.sin(Math.PI / count);
  const size = (d * s) / (1 + s);
  const rho = (d - size) / 2;
  const sign = directionSign(cfg.direction);
  return Array.from({ length: count }, (_, j) => {
    const local = a.angle + (sign * 360 * j) / count;
    return { ...polarToCartesian(a, rho, local), size: size * PART_FILL, angle: a.angle };
  });
}

/** arc: partes escaladas y alineadas lado a lado dentro del sector angular del nodo. */
function arc(count: number, a: NodeAnchor, center: Point, cfg: LayoutConfig): PartSlot[] {
  const sector = a.step >= 360 ? 300 : a.step * ARC_SECTOR_FILL;
  const sub = sector / count;
  const spacing = chordForStep(a.radius, sub);
  const size = Math.min(a.slotSize, spacing * 0.95, a.band * PART_FILL, a.radius * toRad(sub));
  const sign = directionSign(cfg.direction);
  return Array.from({ length: count }, (_, j) => {
    const angle = a.angle + sign * (j - (count - 1) / 2) * sub;
    return { ...polarToCartesian(center, a.radius, angle), size, angle };
  });
}

/** Coloca las partes de un nodo (simple = 1 parte) según el modo de compuestos. */
export function placeCompound(
  count: number,
  anchor: NodeAnchor,
  center: Point,
  cfg: LayoutConfig,
): PartSlot[] {
  if (count <= 0) return [];
  switch (cfg.compoundMode) {
    case 'cluster':
      return cluster(count, anchor, cfg);
    case 'arc':
      return arc(count, anchor, center, cfg);
    case 'radial':
    default:
      return radial(count, anchor, center, cfg);
  }
}
