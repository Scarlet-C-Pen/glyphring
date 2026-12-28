import type { LayoutConfig } from '../types/layout';

export const DEFAULT_LAYOUT: Readonly<LayoutConfig> = {
  size: 1000,
  outerRadius: 400,
  minRadius: 60,
  maxPerRing: 12,
  ringGap: 110,
  glyphSize: 80,
  startAngle: -90,
  direction: 'cw',
  compoundMode: 'radial',
  radialOrder: 'inward',
  rotateGlyphs: true,
  showGuides: false,
  showInnerRings: true,
};

export const MAX_PER_RING_RANGE = { min: 3, max: 64 } as const;
export const GLYPH_SIZE_RANGE = { min: 36, max: 220 } as const;
export const OUTER_RADIUS_RANGE = { min: 160, max: 420 } as const;

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const positive = (v: number, fallback: number): number =>
  Number.isFinite(v) && v > 0 ? v : fallback;

/** Mezcla con los valores por defecto y sanea rangos para que el layout nunca falle. */
export function resolveLayoutConfig(partial: Partial<LayoutConfig> = {}): LayoutConfig {
  const c = { ...DEFAULT_LAYOUT, ...partial };
  const size = positive(c.size, DEFAULT_LAYOUT.size);
  const maxOuter = size * 0.44;
  const minOuter = size * 0.12;
  const outerRadius = clamp(positive(c.outerRadius, size * 0.4), minOuter, maxOuter);
  return {
    ...c,
    size,
    outerRadius,
    minRadius: clamp(Number.isFinite(c.minRadius) ? c.minRadius : 0, 0, outerRadius),
    maxPerRing: Math.round(
      clamp(c.maxPerRing || DEFAULT_LAYOUT.maxPerRing, MAX_PER_RING_RANGE.min, MAX_PER_RING_RANGE.max),
    ),
    ringGap: positive(c.ringGap, DEFAULT_LAYOUT.ringGap),
    glyphSize: positive(c.glyphSize, DEFAULT_LAYOUT.glyphSize),
    startAngle: Number.isFinite(c.startAngle) ? c.startAngle : DEFAULT_LAYOUT.startAngle,
  };
}
