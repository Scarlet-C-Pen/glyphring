/** Reglas semánticas declarativas, editables por el usuario y serializables a JSON. */

/** Dónde se aplica el modificador cuando la regla se cumple. */
export type RuleTarget = 'self' | 'next' | 'prev' | 'ring:outer' | 'ring:current';

export interface CategoryMatch {
  category: string;
}

export interface RuleCondition {
  /** Categoría del nodo evaluado. */
  category: string;
  /** Categoría que debe tener el nodo siguiente (opcional). */
  next?: CategoryMatch;
  /** Categoría que debe tener el nodo anterior (opcional). */
  prev?: CategoryMatch;
  /**
   * false (defecto): en compuestos sólo cuenta la categoría de la cabeza (primer glifo).
   * true: basta con que cualquier parte del compuesto tenga la categoría.
   */
  matchAny?: boolean;
}

export interface RuleAction {
  target: RuleTarget;
  /** Identificador del modificador visual (p. ej. "inverted-spikes", "diagonal-slash"). */
  modifier: string;
}

export interface Rule {
  id: string;
  enabled: boolean;
  description?: string;
  when: RuleCondition;
  then: RuleAction;
}
