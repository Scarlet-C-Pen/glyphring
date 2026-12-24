import { describe, expect, it } from 'vitest';
import { parse } from '../../../src/core/parser';
import { applyRules } from '../../../src/core/parser/rulesEngine';
import type { Rule } from '../../../src/core/types/rules';
import { CHANT, LIBRARY, RULES } from '../../fixtures/library';

describe('parser · resolución de tokens', () => {
  const ast = parse(CHANT, LIBRARY, RULES);

  it('produce 7 nodos con la clasificación simple/compuesto correcta', () => {
    expect(ast.nodes.map((n) => n.kind)).toEqual([
      'compound', 'simple', 'compound', 'simple', 'compound', 'simple', 'compound',
    ]);
    expect(ast.nodes.map((n) => n.parts.length)).toEqual([2, 1, 5, 1, 2, 1, 2]);
  });

  it('marca tokens desconocidos con glyphId null y diagnóstico', () => {
    const krik = ast.nodes[6]!.parts[1]!;
    expect(krik).toEqual({ token: 'Krik', glyphId: null });
    expect(ast.diagnostics).toHaveLength(1);
    expect(ast.diagnostics[0]).toMatchObject({ code: 'unknown-token', token: 'Krik', nodeIndex: 6, partIndex: 1 });
  });

  it('no distingue mayúsculas por defecto, pero es configurable', () => {
    expect(parse('vek', LIBRARY).nodes[0]!.parts[0]!.glyphId).toBe('g-vek');
    expect(parse('vek', LIBRARY, [], { caseSensitive: true }).nodes[0]!.parts[0]!.glyphId).toBeNull();
  });
});

describe('parser · reglas contextuales', () => {
  const ast = parse(CHANT, LIBRARY, RULES);

  it('negación → sujeto aplica inverted-spikes al anillo exterior', () => {
    expect(ast.ringModifiers).toEqual([
      { kind: 'inverted-spikes', ruleId: 'neg-sujeto', scope: 'outer', nodeIndex: 1 },
    ]);
  });

  it('negación → verbo aplica diagonal-slash sobre el nodo siguiente', () => {
    expect(ast.nodes[6]!.modifiers).toEqual([{ kind: 'diagonal-slash', ruleId: 'neg-verbo' }]);
    const others = ast.nodes.filter((_, i) => i !== 6).flatMap((n) => n.modifiers);
    expect(others).toEqual([]);
  });

  it('las reglas desactivadas se ignoran', () => {
    const off = RULES.map((r) => ({ ...r, enabled: false }));
    const res = parse(CHANT, LIBRARY, off);
    expect(res.ringModifiers).toEqual([]);
    expect(res.nodes.every((n) => n.modifiers.length === 0)).toBe(true);
  });

  it('matchAny permite que cualquier parte del compuesto active la regla', () => {
    const rule: Rule = {
      id: 'halo-concepto', enabled: true,
      when: { category: 'concepto', matchAny: true },
      then: { target: 'self', modifier: 'halo' },
    };
    const res = parse('Vek-Sol Sol Krat', LIBRARY, [rule]);
    expect(res.nodes.map((n) => n.modifiers.length)).toEqual([1, 1, 0]);
    const headOnly = parse('Vek-Sol Sol', LIBRARY, [{ ...rule, when: { category: 'concepto' } }]);
    expect(headOnly.nodes.map((n) => n.modifiers.length)).toEqual([0, 1]);
  });

  it('condición prev y objetivo ring:current', () => {
    const rule: Rule = {
      id: 'tras-conector', enabled: true,
      when: { category: 'sujeto', prev: { category: 'conector' } },
      then: { target: 'ring:current', modifier: 'runic-ticks' },
    };
    const res = parse(CHANT, LIBRARY, [rule]);
    expect(res.ringModifiers).toEqual([
      { kind: 'runic-ticks', ruleId: 'tras-conector', scope: 'current', nodeIndex: 4 },
    ]);
  });

  it('applyRules es pura e idempotente', () => {
    const base = parse(CHANT, LIBRARY);
    const snapshot = JSON.stringify(base.nodes);
    const once = applyRules(base.nodes, RULES);
    const twice = applyRules(once.nodes, RULES);
    expect(JSON.stringify(base.nodes)).toBe(snapshot);
    expect(twice.nodes).toEqual(once.nodes);
  });
});
