import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Glyph } from '../../../src/core/types/glyph';
import { assembleSeal, normalizeSvg, parseXml } from '../../../src/core/svg';
import { parse } from '../../../src/core/parser';
import { layoutSeal } from '../../../src/core/layout';
import { buildFilterPayload } from '../../../src/core/filters';
import { createLibraryRepo, parsePack, serializePack } from '../../../src/core/storage';
import { createIdbStore } from '../../../src/platform/idbStore';
import { minClearance } from '../../helpers/geometry';

/** Genera un SVG sintético variado (stroke Inkscape / fill Illustrator / transformaciones). */
function syntheticSvg(i: number): string {
  const vb = 64 + (i % 5) * 48;
  const cx = vb / 2;
  const r = vb * 0.35;
  if (i % 2 === 0) {
    return `<?xml version="1.0"?>
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 ${vb} ${vb}">
        <metadata>editor-${i}</metadata>
        <g inkscape:label="L${i}" transform="translate(4 2)">
          <circle cx="${cx}" cy="${cx}" r="${r}" style="fill:none;stroke:#336699;stroke-width:3"/>
          <path d="M ${cx - r} ${cx} L ${cx + r} ${cx}" fill="none" stroke="#ff00aa" stroke-width="2"/>
        </g>
      </svg>`;
  }
  return `<svg viewBox="0 0 ${vb} ${vb}">
    <script>evil(${i})</script>
    <polygon points="${cx},${cx - r} ${cx + r},${cx + r} ${cx - r},${cx + r}" fill="#cc2244" onclick="nope()"/>
  </svg>`;
}

describe('Fase 5 · estrés y carga masiva (220 SVGs)', () => {
  it('normaliza 220 SVGs variados, persiste en IndexedDB, exporta pack y ensambla 60 nodos sin colisiones', async () => {
    const COUNT = 220;
    const t0 = performance.now();

    const glyphs: Glyph[] = Array.from({ length: COUNT }, (_, i) => {
      const norm = normalizeSvg(syntheticSvg(i));
      expect(norm.kind).toBe(i % 2 === 0 ? 'stroke' : 'fill');
      expect(norm.body).not.toContain('metadata');
      expect(norm.body).not.toContain('script');
      expect(norm.body).not.toContain('onclick');
      expect(norm.body).toContain('currentColor');
      return {
        id: `bulk-${i}`,
        token: `Runa${i}`,
        name: `Runa ${i}`,
        kind: norm.kind,
        body: norm.body,
        category: i % 3 === 0 ? 'concepto' : 'sujeto',
      };
    });

    const elapsedNormalize = performance.now() - t0;
    expect(glyphs).toHaveLength(COUNT);
    expect(elapsedNormalize).toBeLessThan(3000);

    // Persistencia masiva en IndexedDB
    const dbName = `glyphring-stress-${Date.now()}`;
    const repo = createLibraryRepo(createIdbStore(dbName));
    await repo.saveLibrary({ glyphs, categories: [], rules: [] });
    const reloaded = await createLibraryRepo(createIdbStore(dbName)).loadLibrary();
    expect(reloaded.glyphs).toHaveLength(COUNT);

    // Ida y vuelta de paquete .json con 220 glifos
    const json = serializePack(reloaded, { name: 'Estrés 220' });
    expect(parsePack(json).glyphs).toHaveLength(COUNT);

    // Cántico de 60 nodos (con compuestos) sobre varios anillos + filtros chalk y blood
    const chant = Array.from({ length: 60 }, (_, i) =>
      i % 4 === 0 ? `Runa${i}-Runa${i + 1}` : `Runa${i}`,
    ).join(' ');
    const ast = parse(chant, reloaded.glyphs, []);
    expect(ast.diagnostics).toEqual([]);

    const layout = layoutSeal(ast, { maxPerRing: 16, compoundMode: 'radial' });
    expect(layout.rings.length).toBeGreaterThanOrEqual(4);
    expect(minClearance(layout.placements)).toBeGreaterThan(0);

    for (const filterId of ['chalk', 'blood'] as const) {
      const payload = buildFilterPayload(filterId, {}, { layout, seed: 13, color: '#e4e4e7' });
      const svg = assembleSeal(layout, ast, reloaded.glyphs, { strokeWidth: 4 }, payload);
      expect(parseXml(svg)?.tag).toBe('svg');
      expect(svg).toContain(`id="filter-${filterId}"`);
    }
  });
});
