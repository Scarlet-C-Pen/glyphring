import type { Glyph } from '../types/glyph';
import type { Rule } from '../types/rules';
import type { SealAST } from '../types/ast';
import { tokenize } from './tokenizer';
import { buildTokenIndex, resolveNodes, type ResolveOptions } from './resolver';
import { applyRules } from './rulesEngine';

export type ParseOptions = ResolveOptions;

/** Orquestador del parser: texto del cántico → AST con modificadores y diagnósticos. */
export function parse(
  text: string,
  glyphs: readonly Glyph[],
  rules: readonly Rule[] = [],
  opts: ParseOptions = {},
): SealAST {
  const tokens = tokenize(text);
  const index = buildTokenIndex(glyphs, opts);
  const resolved = resolveNodes(tokens.nodes, index, opts);
  const { nodes, ringModifiers } = applyRules(resolved.nodes, rules);
  return {
    nodes,
    ringModifiers,
    diagnostics: [...tokens.diagnostics, ...resolved.diagnostics],
  };
}

export { tokenize } from './tokenizer';
export { buildTokenIndex, resolveNodes } from './resolver';
export { applyRules, nodeCategories } from './rulesEngine';
