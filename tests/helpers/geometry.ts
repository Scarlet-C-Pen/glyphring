import type { Placement } from '../../src/core/types/layout';
import type { SealAST, SealNode } from '../../src/core/types/ast';

/**
 * Menor holgura entre dos glifos cualesquiera, tratándolos como círculos de diámetro `size`.
 * Negativo = se enciman.
 */
export function minClearance(placements: readonly Placement[]): number {
  let min = Number.POSITIVE_INFINITY;
  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      const a = placements[i]!;
      const b = placements[j]!;
      const gap = Math.hypot(a.x - b.x, a.y - b.y) - (a.size + b.size) / 2;
      if (gap < min) min = gap;
    }
  }
  return min;
}

/** AST sintético de n nodos con las cantidades de partes indicadas (cíclicamente). */
export function syntheticAst(n: number, partsPattern: number[] = [1]): SealAST {
  const nodes: SealNode[] = Array.from({ length: n }, (_, i) => {
    const count = partsPattern[i % partsPattern.length] ?? 1;
    const parts = Array.from({ length: count }, (_, k) => ({ token: `T${i}_${k}`, glyphId: `g${i}_${k}` }));
    return { kind: count > 1 ? 'compound' : 'simple', parts, modifiers: [], source: '', offset: 0 };
  });
  return { nodes, ringModifiers: [], diagnostics: [] };
}
