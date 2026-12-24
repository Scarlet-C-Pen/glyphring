import { describe, expect, it } from 'vitest';
import { parse } from '../../../src/core/parser';
import { layoutSeal } from '../../../src/core/layout';
import { assembleSeal } from '../../../src/core/svg/assembler';
import { parseXml } from '../../../src/core/svg/xml';
import type { Glyph } from '../../../src/core/types/glyph';
import { CHANT, LIBRARY, RULES } from '../../fixtures/library';

describe('core/svg · assembler', () => {
  const ast = parse(CHANT, LIBRARY, RULES);
  const layout = layoutSeal(ast);

  it('ensambla un SVG válido con los 14 placements, marcador "?" y modificadores contextuales', () => {
    const svg = assembleSeal(layout, ast, LIBRARY);
    const root = parseXml(svg);
    expect(root?.tag).toBe('svg');
    expect(root?.attrs.viewBox).toBe('0 0 1000 1000');

    expect(svg).toContain('id="seal-root"');
    expect(svg).toContain('data-ring-modifier="inverted-spikes"');
    expect(svg).toContain('data-node-modifier="diagonal-slash"');
    expect(svg).toContain('data-unknown="true"'); // token "Krik"
    expect(svg.match(/data-part="/g)).toHaveLength(14);
  });

  it('aplica fillWeight con feMorphology sólo a glifos de relleno', () => {
    const fillGlyph: Glyph = {
      id: 'g-fill', token: 'Sol', name: 'Sol', kind: 'fill',
      body: '<g fill="currentColor"><circle cx="50" cy="50" r="30"/></g>',
    };
    const strokeGlyph: Glyph = {
      id: 'g-stroke', token: 'Vek', name: 'Vek', kind: 'stroke',
      body: '<g fill="none" stroke="currentColor"><circle cx="50" cy="50" r="30"/></g>',
    };
    const miniAst = parse('Sol Vek', [fillGlyph, strokeGlyph]);
    const miniLayout = layoutSeal(miniAst);

    const dilated = assembleSeal(miniLayout, miniAst, [fillGlyph, strokeGlyph], { fillWeight: 1.5 });
    expect(dilated).toContain('<feMorphology operator="dilate" radius="1.5"/>');
    expect(dilated.match(/filter="url\(#glyph-fill-weight\)"/g)).toHaveLength(1);

    const eroded = assembleSeal(miniLayout, miniAst, [fillGlyph, strokeGlyph], { fillWeight: -1 });
    expect(eroded).toContain('<feMorphology operator="erode" radius="1"/>');
  });

  it('soporta guías, estilos de borde y payload de filtro procedural', () => {
    const guided = layoutSeal(ast, { showGuides: true });
    const svg = assembleSeal(
      guided,
      ast,
      LIBRARY,
      { borderStyle: 'ornate', color: '#dc2626', strokeWidth: 3.5, background: '#09090b' },
      {
        defs: '<filter id="f-test"><feGaussianBlur stdDeviation="2"/></filter>',
        rootFilter: 'url(#f-test)',
        overlay: '<path d="M500 500 L500 600" stroke="currentColor"/>',
      },
    );
    expect(svg).toContain('stroke-dasharray="4 6"');
    expect(svg).toContain('color="#dc2626"');
    expect(svg).toContain('stroke-width="3.5"');
    expect(svg).toContain('fill="#09090b"');
    expect(svg).toContain('filter="url(#f-test)"');
    expect(svg).toContain('data-layer="filter-overlay"');
    expect(parseXml(svg)?.tag).toBe('svg');
  });

  it('borderStyle="none" sin guías omite la capa de bordes', () => {
    const svg = assembleSeal(layout, ast, LIBRARY, { borderStyle: 'none' });
    expect(svg).not.toContain('data-layer="borders"');
  });

  it('showInnerRings=false deja únicamente el aro exterior incluso con varios anillos', () => {
    const multiAst = parse(Array(20).fill('Vek').join(' '), LIBRARY);
    const withInner = assembleSeal(layoutSeal(multiAst, { maxPerRing: 8, showInnerRings: true }), multiAst, LIBRARY);
    const outerOnly = assembleSeal(layoutSeal(multiAst, { maxPerRing: 8, showInnerRings: false }), multiAst, LIBRARY);
    const bordersOf = (s: string) => s.match(/<g data-layer="borders">([\s\S]*?)<\/g>/)?.[1] ?? '';
    expect(bordersOf(withInner).match(/<circle /g)?.length).toBeGreaterThan(1);
    expect(bordersOf(outerOnly).match(/<circle /g)).toHaveLength(1);
  });

  it('diagonal-slash se centra exactamente sobre cada placement del compuesto en radial, cluster y arc', () => {
    for (const mode of ['radial', 'cluster', 'arc'] as const) {
      const mLayout = layoutSeal(ast, { compoundMode: mode });
      const svg = assembleSeal(mLayout, ast, LIBRARY);
      const slashGroup = svg.match(/<g data-node-modifier="diagonal-slash"[^>]*>([\s\S]*?)<\/g>/)?.[1] ?? '';
      const lines = slashGroup.match(/<line [^>]+>/g) ?? [];
      const parts = mLayout.placements.filter((p) => p.nodeIndex === 6);
      expect(lines).toHaveLength(parts.length);
      for (const p of parts) {
        const expectedPos = `translate(${Number(p.x.toFixed(2))} ${Number(p.y.toFixed(2))})`;
        expect(lines.some((l) => l.includes(expectedPos))).toBe(true);
      }
    }
  });
});
