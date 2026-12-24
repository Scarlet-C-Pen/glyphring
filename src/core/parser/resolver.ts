import type { Glyph } from '../types/glyph';
import type { Diagnostic, GlyphRef, SealNode } from '../types/ast';
import type { RawNode } from './tokenizer';

export interface ResolveOptions {
  /** Distingue mayúsculas en los tokens. Por defecto false. */
  caseSensitive?: boolean;
}

export type TokenIndex = ReadonlyMap<string, Glyph>;

const keyOf = (token: string, caseSensitive: boolean): string =>
  caseSensitive ? token : token.toLowerCase();

/** Índice token → glifo. Ante tokens duplicados gana el primero. */
export function buildTokenIndex(glyphs: readonly Glyph[], opts: ResolveOptions = {}): TokenIndex {
  const cs = opts.caseSensitive ?? false;
  const index = new Map<string, Glyph>();
  for (const g of glyphs) {
    const key = keyOf(g.token, cs);
    if (!index.has(key)) index.set(key, g);
  }
  return index;
}

function resolveRef(token: string, index: TokenIndex, cs: boolean): GlyphRef {
  const glyph = index.get(keyOf(token, cs));
  if (!glyph) return { token, glyphId: null };
  return glyph.category !== undefined
    ? { token, glyphId: glyph.id, category: glyph.category }
    : { token, glyphId: glyph.id };
}

/** Convierte nodos crudos en nodos del AST; los tokens desconocidos quedan con glyphId null. */
export function resolveNodes(
  raw: readonly RawNode[],
  index: TokenIndex,
  opts: ResolveOptions = {},
): { nodes: SealNode[]; diagnostics: Diagnostic[] } {
  const cs = opts.caseSensitive ?? false;
  const diagnostics: Diagnostic[] = [];

  const nodes = raw.map((r, nodeIndex): SealNode => {
    const parts = r.parts.map((token, partIndex) => {
      const ref = resolveRef(token, index, cs);
      if (ref.glyphId === null) {
        diagnostics.push({
          level: 'warning',
          code: 'unknown-token',
          message: `Token desconocido: "${token}"`,
          nodeIndex,
          partIndex,
          token,
          offset: r.offset,
        });
      }
      return ref;
    });
    return {
      kind: parts.length > 1 ? 'compound' : 'simple',
      parts,
      modifiers: [],
      source: r.source,
      offset: r.offset,
    };
  });

  return { nodes, diagnostics };
}
