import type { RingModifier, SealNode } from '../types/ast';
import type { Rule } from '../types/rules';

export interface RulesResult {
  nodes: SealNode[];
  ringModifiers: RingModifier[];
}

/** Categorías relevantes de un nodo: sólo la cabeza, o todas las partes si matchAny. */
export function nodeCategories(node: SealNode, matchAny = false): string[] {
  const refs = matchAny ? node.parts : node.parts.slice(0, 1);
  return refs.flatMap((p) => (p.category !== undefined ? [p.category] : []));
}

function hasCategory(node: SealNode | undefined, category: string, matchAny: boolean): boolean {
  return node !== undefined && nodeCategories(node, matchAny).includes(category);
}

function ruleMatches(rule: Rule, nodes: readonly SealNode[], i: number): boolean {
  const { category, next, prev, matchAny = false } = rule.when;
  if (!hasCategory(nodes[i], category, matchAny)) return false;
  if (next && !hasCategory(nodes[i + 1], next.category, matchAny)) return false;
  if (prev && !hasCategory(nodes[i - 1], prev.category, matchAny)) return false;
  return true;
}

function addNodeModifier(node: SealNode | undefined, kind: string, ruleId: string): void {
  if (!node) return;
  if (node.modifiers.some((m) => m.kind === kind && m.ruleId === ruleId)) return;
  node.modifiers.push({ kind, ruleId });
}

/**
 * Evalúa las reglas declarativas sobre una ventana prev/self/next.
 * Es pura: no muta la entrada. Es idempotente: no duplica modificadores.
 */
export function applyRules(input: readonly SealNode[], rules: readonly Rule[]): RulesResult {
  const nodes = input.map((n) => ({ ...n, modifiers: [...n.modifiers] }));
  const ringModifiers: RingModifier[] = [];
  const seenRing = new Set<string>();

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const { target, modifier } = rule.then;

    for (let i = 0; i < nodes.length; i++) {
      if (!ruleMatches(rule, nodes, i)) continue;

      if (target === 'self') addNodeModifier(nodes[i], modifier, rule.id);
      else if (target === 'next') addNodeModifier(nodes[i + 1], modifier, rule.id);
      else if (target === 'prev') addNodeModifier(nodes[i - 1], modifier, rule.id);
      else {
        const scope = target === 'ring:outer' ? 'outer' : 'current';
        const key = `${scope}:${modifier}:${scope === 'outer' ? '' : i}`;
        if (seenRing.has(key)) continue;
        seenRing.add(key);
        ringModifiers.push({ kind: modifier, ruleId: rule.id, scope, nodeIndex: i });
      }
    }
  }

  return { nodes, ringModifiers };
}
