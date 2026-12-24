import { describe, expect, it } from 'vitest';
import { layoutSeal } from '../../../src/core/layout';
import { parse } from '../../../src/core/parser';
import type { CompoundMode } from '../../../src/core/types/layout';
import { CHANT, LIBRARY, RULES } from '../../fixtures/library';
import { minClearance, syntheticAst } from '../../helpers/geometry';

const MODES: CompoundMode[] = ['radial', 'cluster', 'arc'];
const ast = parse(CHANT, LIBRARY, RULES);

describe.each(MODES)('compuestos · modo %s', (compoundMode) => {
  const layout = layoutSeal(ast, { compoundMode });

  it('genera una colocación por cada glifo del cántico (14)', () => {
    expect(layout.placements).toHaveLength(14);
    const krik = layout.placements.find((p) => p.token === 'Krik');
    expect(krik?.glyphId).toBeNull();
  });

  it('ningún glifo se encima con otro', () => {
    expect(minClearance(layout.placements)).toBeGreaterThan(0);
  });

  it('las partes de un compuesto caben en la celda de su nodo', () => {
    for (const anchor of layout.anchors) {
      const parts = layout.placements.filter((p) => p.nodeIndex === anchor.nodeIndex);
      for (const p of parts) expect(p.size).toBeLessThanOrEqual(anchor.slotSize + 1e-9);
    }
  });

  it('cantos densos y compuestos largos en varios anillos tampoco se enciman', () => {
    const dense = layoutSeal(syntheticAst(40, [1, 3, 5, 2]), { compoundMode, maxPerRing: 14 });
    expect(dense.rings.length).toBeGreaterThan(1);
    expect(minClearance(dense.placements)).toBeGreaterThan(0);
  });
});

describe('compuestos · geometría específica', () => {
  const radius = (p: { x: number; y: number }) => Math.hypot(p.x - 500, p.y - 500);
  const big = (mode: CompoundMode, extra = {}) =>
    layoutSeal(ast, { compoundMode: mode, ...extra }).placements.filter((p) => p.nodeIndex === 2);

  it('radial inward: del borde hacia el centro, mismo ángulo', () => {
    const r = big('radial').map(radius);
    expect([...r].sort((a, b) => b - a)).toEqual(r);
  });

  it('radial outward: del centro hacia el borde', () => {
    const r = big('radial', { radialOrder: 'outward' }).map(radius);
    expect([...r].sort((a, b) => a - b)).toEqual(r);
  });

  it('arc: todas las partes sobre el mismo radio, lado a lado', () => {
    const parts = big('arc');
    for (const p of parts) expect(radius(p)).toBeCloseTo(400);
    expect(new Set(parts.map((p) => p.rotation.toFixed(3))).size).toBe(5);
  });

  it('cluster: partes equidistantes del ancla del nodo', () => {
    const layout = layoutSeal(ast, { compoundMode: 'cluster' });
    const a = layout.anchors[2]!;
    const d = layout.placements.filter((p) => p.nodeIndex === 2).map((p) => Math.hypot(p.x - a.x, p.y - a.y));
    for (const v of d) expect(v).toBeCloseTo(d[0]!);
  });

  it('rotateGlyphs=false deja los glifos derechos', () => {
    const layout = layoutSeal(ast, { rotateGlyphs: false });
    expect(layout.placements.every((p) => p.rotation === 0)).toBe(true);
  });
});
