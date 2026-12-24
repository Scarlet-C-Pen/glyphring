import { describe, expect, it } from 'vitest';
import {
  FILTERS,
  buildFilterPayload,
  createRng,
  defaultFilterParams,
  getFilter,
  type FilterId,
} from '../../../src/core/filters';
import { parse } from '../../../src/core/parser';
import { layoutSeal } from '../../../src/core/layout';
import { assembleSeal } from '../../../src/core/svg/assembler';
import { parseXml } from '../../../src/core/svg/xml';
import { CHANT, LIBRARY, RULES } from '../../fixtures/library';

const ast = parse(CHANT, LIBRARY, RULES);
const layout = layoutSeal(ast);
const ctx = { layout, seed: 42, color: '#e4e4e7' };

describe('core/filters · registro y PRNG', () => {
  it('expone los 4 filtros requeridos en orden', () => {
    expect(FILTERS.map((fl) => fl.id)).toEqual(['clean', 'chalk', 'blood', 'glow']);
  });

  it('createRng es determinista para la misma semilla y varía con otra', () => {
    const a = createRng(123);
    const b = createRng(123);
    const c = createRng(456);
    const seqA = [a(), a(), a()];
    const seqB = [b(), b(), b()];
    const seqC = [c(), c(), c()];
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
  });
});

describe('core/filters · generación de payloads', () => {
  it('clean no inyecta defs ni atributo filter', () => {
    const payload = buildFilterPayload('clean', {}, ctx);
    expect(payload).toEqual({});
  });

  it('chalk usa feTurbulence + feDisplacementMap + máscara de grano en userSpaceOnUse', () => {
    const payload = buildFilterPayload('chalk', { roughness: 6, grain: 0.7 }, ctx);
    expect(payload.rootFilter).toBe('url(#filter-chalk)');
    expect(payload.defs).toContain('filterUnits="userSpaceOnUse"');
    expect(payload.defs).toContain('<feTurbulence');
    expect(payload.defs).toContain('<feDisplacementMap');
    expect(payload.defs).toContain('scale="6"');
    expect(payload.defs).toContain('<feComposite');
  });

  it('blood usa feTurbulence + feMorphology + feSpecularLighting y genera escurrimientos deterministas', () => {
    const p1 = buildFilterPayload('blood', { drips: 6, viscosity: 2.5 }, ctx);
    const p2 = buildFilterPayload('blood', { drips: 6, viscosity: 2.5 }, ctx);
    const pOtherSeed = buildFilterPayload('blood', { drips: 6, viscosity: 2.5 }, { ...ctx, seed: 99 });
    const noDrips = buildFilterPayload('blood', { drips: 0 }, ctx);

    expect(p1.rootFilter).toBe('url(#filter-blood)');
    expect(p1.defs).toContain('<feMorphology');
    expect(p1.defs).toContain('<feSpecularLighting');
    expect(p1.overlay).toBe(p2.overlay);
    expect(p1.overlay).not.toBe(pOtherSeed.overlay);
    expect(p1.overlay?.match(/<circle /g)).toHaveLength(6);
    expect(noDrips.overlay).toBeUndefined();
  });

  it('cada escurrimiento de blood nace sobre un placement real en cualquier modo de compuesto', () => {
    for (const mode of ['radial', 'cluster', 'arc'] as const) {
      const mLayout = layoutSeal(ast, { compoundMode: mode });
      const payload = buildFilterPayload('blood', { drips: 10 }, { layout: mLayout, seed: 42, color: '#991b1b' });
      const starts = [...(payload.overlay ?? '').matchAll(/M([\d.-]+) ([\d.-]+) L/g)].map((m) => ({
        x: Number(m[1]),
        y: Number(m[2]),
      }));
      expect(starts).toHaveLength(10);
      for (const s of starts) {
        const hitsPlacement = mLayout.placements.some(
          (p) => Math.abs(s.x - p.x) <= p.size * 0.5 && Math.abs(s.y - p.y) <= p.size * 0.5,
        );
        expect(hitsPlacement).toBe(true);
      }
    }
  });

  it('glow usa doble feGaussianBlur + feMerge con color personalizable', () => {
    const payload = buildFilterPayload('glow', { intensity: 8, glowColor: '#a855f7' }, ctx);
    expect(payload.rootFilter).toBe('url(#filter-glow)');
    expect(payload.defs).toContain('flood-color="#a855f7"');
    expect(payload.defs?.match(/<feGaussianBlur/g)).toHaveLength(2);
    expect(payload.defs).toContain('<feMerge>');
  });

  it.each<FilterId>(['clean', 'chalk', 'blood', 'glow'])(
    'integración con assembleSeal produce SVG XML válido para "%s"',
    (id) => {
      const fl = getFilter(id);
      const payload = buildFilterPayload(id, defaultFilterParams(fl), ctx);
      const svg = assembleSeal(layout, ast, LIBRARY, { color: fl.suggestedColor ?? '#e4e4e7' }, payload);
      const root = parseXml(svg);
      expect(root?.tag).toBe('svg');
      expect(svg).toContain('id="seal-root"');
    },
  );
});
