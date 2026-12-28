import { describe, expect, it } from 'vitest';
import { allocateRings, OUTER_EDGE_RATIO, ringOfNode } from '../../../src/core/layout/ringAllocator';
import { GLYPH_SIZE_RANGE, layoutSeal, OUTER_RADIUS_RANGE, resolveLayoutConfig } from '../../../src/core/layout';
import { minClearance, syntheticAst } from '../../helpers/geometry';

const cfg = resolveLayoutConfig({ maxPerRing: 12 });

describe('ringAllocator · desbordamiento', () => {
  it('sin nodos no hay anillos', () => {
    expect(allocateRings(0, cfg)).toEqual([]);
  });

  it('hasta maxPerRing todo cabe en el anillo exterior', () => {
    const rings = allocateRings(12, cfg);
    expect(rings).toHaveLength(1);
    expect(rings[0]).toMatchObject({ index: 0, radius: 400, nodeCount: 12, startNode: 0 });
  });

  it('llena primero el exterior y desborda a anillos interiores (25 nodos, máx 12 → 3 anillos)', () => {
    const rings = allocateRings(25, cfg);
    expect(rings.map((r) => r.nodeCount)).toEqual([12, 8, 5]);
    expect(rings.map((r) => r.startNode)).toEqual([0, 12, 20]);
    expect(rings.map((r) => r.radius)).toEqual([400, 290, 180]);
  });

  it('la capacidad interior es proporcional a la circunferencia (mín. 3)', () => {
    const rings = allocateRings(200, cfg);
    for (const r of rings.slice(1, -1)) {
      expect(r.capacity).toBe(Math.max(3, Math.floor((12 * r.radius) / 400)));
    }
  });

  it('respeta el radio mínimo comprimiendo la separación', () => {
    const rings = allocateRings(60, cfg);
    expect(rings.reduce((s, r) => s + r.nodeCount, 0)).toBe(60);
    expect(Math.min(...rings.map((r) => r.radius))).toBeGreaterThanOrEqual(cfg.minRadius);
  });

  it('ringOfNode localiza el anillo de cada nodo', () => {
    const rings = allocateRings(25, cfg);
    expect([0, 11, 12, 19, 20, 24, 25].map((i) => ringOfNode(i, rings))).toEqual([0, 0, 1, 1, 2, 2, -1]);
  });
});

describe('layout · sin encimados', () => {
  it.each([5, 12, 13, 25, 40, 60, 120])('%i nodos simples no se enciman', (n) => {
    const layout = layoutSeal(syntheticAst(n), { maxPerRing: 12 });
    expect(layout.placements).toHaveLength(n);
    expect(minClearance(layout.placements)).toBeGreaterThan(0);
  });

  it.each([8, 14, 20])('slider maxPerRing=%i se respeta en el exterior', (max) => {
    const layout = layoutSeal(syntheticAst(50), { maxPerRing: max });
    expect(layout.rings[0]!.nodeCount).toBe(max);
  });

  it('el primer nodo está a las 12 y el segundo avanza en sentido horario', () => {
    const layout = layoutSeal(syntheticAst(4));
    const [a, b] = layout.anchors;
    expect(a!.x).toBeCloseTo(500);
    expect(a!.y).toBeCloseTo(100);
    expect(b!.x).toBeCloseTo(900);
    expect(b!.y).toBeCloseTo(500);
  });

  it('resuelve modificadores ring:outer y ring:current a índices concretos', () => {
    const ast = syntheticAst(25);
    ast.ringModifiers = [
      { kind: 'inverted-spikes', ruleId: 'r1', scope: 'outer', nodeIndex: 22 },
      { kind: 'runic-ticks', ruleId: 'r2', scope: 'current', nodeIndex: 22 },
      { kind: 'runic-ticks', ruleId: 'r2', scope: 'current', nodeIndex: 23 },
    ];
    expect(layoutSeal(ast).ringModifiers).toEqual([
      { ringIndex: 0, kind: 'inverted-spikes', ruleId: 'r1' },
      { ringIndex: 2, kind: 'runic-ticks', ruleId: 'r2' },
    ]);
  });
});

describe('layout · 1 anillo con glifos grandes y radio base', () => {
  it('permite glifos de hasta 220px en 1 anillo sin recortar el viewBox ni encimarlos', () => {
    const layout = layoutSeal(syntheticAst(4), { glyphSize: GLYPH_SIZE_RANGE.max });
    const ring = layout.rings[0]!;
    expect(layout.rings).toHaveLength(1);
    expect(ring.slotSize).toBeCloseTo(220, 4);
    expect(ring.radius + ring.band * 0.52).toBeLessThanOrEqual(layout.config.size * OUTER_EDGE_RATIO + 1e-6);
    expect(minClearance(layout.placements)).toBeGreaterThan(0);
  });

  it('radio base compacto reduce el espacio vacío sin solapar glifos', () => {
    const compact = layoutSeal(syntheticAst(4), { outerRadius: OUTER_RADIUS_RANGE.min, glyphSize: 160 });
    const ring = compact.rings[0]!;
    expect(ring.radius).toBe(OUTER_RADIUS_RANGE.min);
    expect(ring.slotSize).toBeCloseTo(160, 4);
    expect(ring.radius + ring.band * 0.52).toBeLessThanOrEqual(compact.config.size * OUTER_EDGE_RATIO + 1e-6);
    expect(minClearance(compact.placements)).toBeGreaterThan(0);
  });

  it('resolveLayoutConfig acota outerRadius extremo dentro de márgenes seguros', () => {
    expect(resolveLayoutConfig({ outerRadius: 900 }).outerRadius).toBe(440);
    expect(resolveLayoutConfig({ outerRadius: 20 }).outerRadius).toBe(120);
  });
});
