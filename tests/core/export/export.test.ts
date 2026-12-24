import { describe, expect, it, vi } from 'vitest';
import { parse } from '../../../src/core/parser';
import { layoutSeal } from '../../../src/core/layout';
import { assembleSeal, parseXml } from '../../../src/core/svg';
import { buildFilterPayload } from '../../../src/core/filters';
import { exportToPng, prepareSvgForExport, prepareSvgForPng, type Rasterizer } from '../../../src/core/export';
import { CHANT, LIBRARY, RULES } from '../../fixtures/library';

const ast = parse(CHANT, LIBRARY, RULES);
const layout = layoutSeal(ast);
const bloodPayload = buildFilterPayload('blood', { drips: 4 }, { layout, seed: 7, color: '#991b1b' });
const bloodSvg = assembleSeal(layout, ast, LIBRARY, { color: '#991b1b' }, bloodPayload);

describe('core/export · toSvg', () => {
  it('genera SVG autocontenido con cabecera XML, dimensiones y color resuelto', () => {
    const out = prepareSvgForExport(bloodSvg, {
      width: 1000,
      height: 1000,
      resolveColor: '#991b1b',
    });
    expect(out.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(out).toContain('width="1000"');
    expect(out).toContain('height="1000"');
    expect(out).not.toContain('currentColor');
    expect(out).toContain('id="filter-blood"');
    expect(parseXml(out)?.tag).toBe('svg');
  });

  it('includeFilters=false entrega vector puro sin filtros procedurales ni overlay', () => {
    const clean = prepareSvgForExport(bloodSvg, { includeFilters: false });
    expect(clean).not.toContain('id="filter-blood"');
    expect(clean).not.toContain('filter="url(#filter-blood)"');
    expect(clean).not.toContain('data-layer="filter-overlay"');
    expect(clean).not.toContain('<defs></defs>');
    expect(parseXml(clean)?.tag).toBe('svg');
  });
});

describe('core/export · toPng', () => {
  it('prepara el SVG con dimensiones 2K/4K, trazo escalado y filtros activos', () => {
    const thickSvg = assembleSeal(layout, ast, LIBRARY, { color: '#991b1b', strokeWidth: 8 }, bloodPayload);
    const svg2k = prepareSvgForPng(thickSvg, { resolution: 2048 });
    const svg4k = prepareSvgForPng(thickSvg, { resolution: 4096 });
    expect(svg2k).toContain('width="2048" height="2048"');
    expect(svg2k).toContain('id="filter-blood"');
    expect(svg2k).toContain('stroke-width="16.384"');
    expect(svg4k).toContain('stroke-width="32.768"');
    expect(svg2k.startsWith('<svg ')).toBe(true);
  });

  it('exportToPng delega en el Rasterizer inyectado con la resolución 4K', async () => {
    const fakeBytes = new Uint8Array([137, 80, 78, 71]);
    const rasterize = vi.fn().mockResolvedValue(fakeBytes);
    const rasterizer: Rasterizer<Uint8Array> = { rasterize };

    const result = await exportToPng(bloodSvg, { resolution: 4096, resolveColor: '#991b1b' }, rasterizer);
    expect(result).toBe(fakeBytes);
    expect(rasterize).toHaveBeenCalledTimes(1);
    const [svgArg, w, h] = rasterize.mock.calls[0] as [string, number, number];
    expect(w).toBe(4096);
    expect(h).toBe(4096);
    expect(svgArg).toContain('width="4096" height="4096"');
    expect(svgArg).not.toContain('currentColor');
  });

  it('rechaza resoluciones fuera de rango', () => {
    expect(() => prepareSvgForPng(bloodSvg, { resolution: 16 as 2048 })).toThrow('Resolución PNG');
  });
});
