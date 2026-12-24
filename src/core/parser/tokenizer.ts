import type { Diagnostic } from '../types/ast';

/** Nodo crudo: partes textuales aún sin resolver contra la biblioteca. */
export interface RawNode {
  parts: string[];
  source: string;
  offset: number;
}

export interface TokenizeResult {
  nodes: RawNode[];
  diagnostics: Diagnostic[];
}

const NODE_RE = /\S+/g;
const COMPOUND_SEP = '-';

/**
 * Tokenización en 2 niveles:
 *  - Cualquier secuencia de espacios en blanco separa nodos principales.
 *  - El guion "-" agrupa varios glifos en un nodo compuesto.
 * Partes vacías ("Vek--Sol", "-Vek", "Vek-") se descartan con diagnóstico.
 */
export function tokenize(text: string): TokenizeResult {
  const nodes: RawNode[] = [];
  const diagnostics: Diagnostic[] = [];

  for (const match of text.matchAll(NODE_RE)) {
    const source = match[0];
    const offset = match.index ?? 0;
    const pieces = source.split(COMPOUND_SEP);
    const parts = pieces.filter((p) => p.length > 0);

    if (parts.length === 0) {
      diagnostics.push({
        level: 'warning',
        code: 'empty-node',
        message: `Nodo vacío ignorado: "${source}"`,
        offset,
      });
      continue;
    }
    if (parts.length !== pieces.length) {
      diagnostics.push({
        level: 'warning',
        code: 'empty-part',
        message: `Guion sobrante en "${source}"`,
        nodeIndex: nodes.length,
        offset,
      });
    }
    nodes.push({ parts, source, offset });
  }

  return { nodes, diagnostics };
}
