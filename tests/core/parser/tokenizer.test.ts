import { describe, expect, it } from 'vitest';
import { tokenize } from '../../../src/core/parser/tokenizer';
import { CHANT } from '../../fixtures/library';

describe('tokenizer', () => {
  it('separa nodos por espacios y compuestos por guiones (ejemplo oficial)', () => {
    const { nodes, diagnostics } = tokenize(CHANT);
    expect(nodes.map((n) => n.parts)).toEqual([
      ['Vek', 'Krat'],
      ['Zek'],
      ['Vek', 'Sol', 'San', 'Kral', 'Vax'],
      ['Te'],
      ['Vok', 'Sol'],
      ['Ka'],
      ['Lum', 'Krik'],
    ]);
    expect(diagnostics).toEqual([]);
  });

  it('tolera espacios múltiples, tabs y saltos de línea', () => {
    const { nodes } = tokenize('  Vek \t Sol\n\nKa  ');
    expect(nodes.map((n) => n.source)).toEqual(['Vek', 'Sol', 'Ka']);
  });

  it('registra el offset de cada nodo', () => {
    const { nodes } = tokenize('Vek  Sol-Ka');
    expect(nodes.map((n) => n.offset)).toEqual([0, 5]);
  });

  it('descarta partes vacías y emite diagnóstico', () => {
    const { nodes, diagnostics } = tokenize('Vek--Sol -Ka Lum-');
    expect(nodes.map((n) => n.parts)).toEqual([['Vek', 'Sol'], ['Ka'], ['Lum']]);
    expect(diagnostics.map((d) => d.code)).toEqual(['empty-part', 'empty-part', 'empty-part']);
  });

  it('ignora nodos formados sólo por guiones', () => {
    const { nodes, diagnostics } = tokenize('Vek --- Sol');
    expect(nodes).toHaveLength(2);
    expect(diagnostics[0]?.code).toBe('empty-node');
  });

  it('texto vacío produce cero nodos', () => {
    expect(tokenize('   ').nodes).toEqual([]);
  });
});
