/** Árbol sintáctico del cántico: texto → nodos (simples o compuestos) + modificadores. */

export interface GlyphRef {
  /** Token tal cual aparece en el cántico. */
  token: string;
  /** null cuando el token no existe en la biblioteca (se dibuja un marcador "?"). */
  glyphId: string | null;
  category?: string;
}

/** Modificador visual aplicado sobre un nodo concreto (p. ej. "diagonal-slash"). */
export interface NodeModifier {
  kind: string;
  ruleId: string;
}

export type RingScope = 'outer' | 'current';

/** Modificador de borde aplicado a un anillo (p. ej. "inverted-spikes"). */
export interface RingModifier {
  kind: string;
  ruleId: string;
  scope: RingScope;
  /** Nodo que disparó la regla; con scope "current" determina el anillo. */
  nodeIndex: number;
}

export type NodeKind = 'simple' | 'compound';

/** Nodo principal de la circunferencia. Un nodo simple tiene exactamente una parte. */
export interface SealNode {
  kind: NodeKind;
  parts: GlyphRef[];
  modifiers: NodeModifier[];
  /** Texto original del nodo (p. ej. "Vek-Sol"). */
  source: string;
  /** Posición (en caracteres) del nodo dentro del cántico. */
  offset: number;
}

export type DiagnosticLevel = 'info' | 'warning' | 'error';
export type DiagnosticCode = 'unknown-token' | 'empty-part' | 'empty-node';

export interface Diagnostic {
  level: DiagnosticLevel;
  code: DiagnosticCode;
  message: string;
  nodeIndex?: number;
  partIndex?: number;
  token?: string;
  offset?: number;
}

export interface SealAST {
  nodes: SealNode[];
  ringModifiers: RingModifier[];
  diagnostics: Diagnostic[];
}
