/** Validación manual del esquema de paquetes GlyphRing (sin dependencias externas). */
import type { Category, Glyph } from '../types/glyph';
import type { Rule, RuleTarget } from '../types/rules';

const VALID_TARGETS = new Set<RuleTarget>(['self', 'next', 'prev', 'ring:outer', 'ring:current']);

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';

export function validateGlyph(v: unknown, idx: number): Glyph {
  if (!isRecord(v) || !isStr(v.id) || !isStr(v.token) || !isStr(v.name) || !isStr(v.body)) {
    throw new Error(`Glifo inválido en posición ${idx}.`);
  }
  if (v.kind !== 'stroke' && v.kind !== 'fill') {
    throw new Error(`Tipo de glifo inválido en "${v.token}": debe ser "stroke" o "fill".`);
  }
  return {
    id: v.id,
    token: v.token.trim(),
    name: v.name.trim(),
    kind: v.kind,
    body: v.body,
    ...(isStr(v.category) && v.category.trim() ? { category: v.category.trim() } : {}),
  };
}

export function validateCategory(v: unknown, idx: number): Category {
  if (!isRecord(v) || !isStr(v.id) || !isStr(v.label)) {
    throw new Error(`Categoría inválida en posición ${idx}.`);
  }
  return {
    id: v.id.trim(),
    label: v.label.trim(),
    ...(isStr(v.color) ? { color: v.color } : {}),
  };
}

export function validateRule(v: unknown, idx: number): Rule {
  if (!isRecord(v) || !isStr(v.id) || typeof v.enabled !== 'boolean' || !isRecord(v.when) || !isRecord(v.then)) {
    throw new Error(`Regla inválida en posición ${idx}.`);
  }
  if (!isStr(v.when.category) || !isStr(v.then.modifier) || !VALID_TARGETS.has(v.then.target as RuleTarget)) {
    throw new Error(`Condición o acción inválida en regla "${v.id}".`);
  }
  return {
    id: v.id,
    enabled: v.enabled,
    ...(isStr(v.description) ? { description: v.description } : {}),
    when: {
      category: v.when.category,
      ...(isRecord(v.when.next) && isStr(v.when.next.category) ? { next: { category: v.when.next.category } } : {}),
      ...(isRecord(v.when.prev) && isStr(v.when.prev.category) ? { prev: { category: v.when.prev.category } } : {}),
      ...(typeof v.when.matchAny === 'boolean' ? { matchAny: v.when.matchAny } : {}),
    },
    then: { target: v.then.target as RuleTarget, modifier: v.then.modifier },
  };
}
