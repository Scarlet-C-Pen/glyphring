/** Paquete inicial de demostración para probar la app desde el primer segundo. */
import type { Category, Glyph } from '../core/types/glyph';
import type { Rule } from '../core/types/rules';
import type { LibrarySnapshot } from '../core/storage/db';

const stroke = (id: string, token: string, name: string, category: string | undefined, inner: string): Glyph => ({
  id,
  token,
  name,
  kind: 'stroke',
  body: `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`,
  ...(category ? { category } : {}),
});

const fill = (id: string, token: string, name: string, category: string, inner: string): Glyph => ({
  id,
  token,
  name,
  kind: 'fill',
  body: `<g fill="currentColor" stroke="none">${inner}</g>`,
  category,
});

const VE = 'vector-effect="non-scaling-stroke"';

export const STARTER_CHANT = 'Vek-Krat Zek Vek-Sol-San-Kral-Vax Te Vok-Sol Ka Lum-Krik';

export const STARTER_CATEGORIES: Category[] = [
  { id: 'sujeto', label: 'Sujeto', color: '#38bdf8' },
  { id: 'verbo', label: 'Verbo', color: '#f472b6' },
  { id: 'concepto', label: 'Concepto', color: '#a78bfa' },
  { id: 'negacion', label: 'Negación', color: '#f87171' },
  { id: 'conector', label: 'Conector', color: '#fbbf24' },
];

export const STARTER_RULES: Rule[] = [
  {
    id: 'rule-neg-sujeto',
    enabled: true,
    description: 'Negación antes de sujeto → púas invertidas en el anillo exterior',
    when: { category: 'negacion', next: { category: 'sujeto' } },
    then: { target: 'ring:outer', modifier: 'inverted-spikes' },
  },
  {
    id: 'rule-neg-verbo',
    enabled: true,
    description: 'Negación antes de verbo → trazo diagonal sobre el nodo siguiente',
    when: { category: 'negacion', next: { category: 'verbo' } },
    then: { target: 'next', modifier: 'diagonal-slash' },
  },
];

export const STARTER_GLYPHS: Glyph[] = [
  stroke('st-vek', 'Vek', 'Espíritu', 'sujeto', `<path d="M50 12 L84 78 L16 78 Z M50 32 L50 78" ${VE}/>`),
  stroke('st-vok', 'Vok', 'Recipiente', 'sujeto', `<path d="M20 22 L80 22 L62 84 L38 84 Z M32 50 L68 50" ${VE}/>`),
  stroke('st-krat', 'Krat', 'Vincular', 'verbo', `<path d="M22 20 L78 80 M78 20 L22 80" ${VE}/><circle cx="50" cy="50" r="18" ${VE}/>`),
  stroke('st-lum', 'Lum', 'Despertar', 'verbo', `<path d="M50 10 L50 90 M16 50 L84 50 M26 26 L74 74 M74 26 L26 74" ${VE}/>`),
  stroke('st-zek', 'Zek', 'Vacío', 'negacion', `<circle cx="50" cy="50" r="34" ${VE}/><path d="M22 78 L78 22" ${VE}/>`),
  stroke('st-ka', 'Ka', 'Ruptura', 'negacion', `<path d="M20 28 L50 58 L80 28 M20 72 L80 72 M50 58 L50 86" ${VE}/>`),
  stroke('st-te', 'Te', 'Nexo', 'conector', `<path d="M16 50 L84 50 M50 20 L80 50 L50 80 M24 34 L24 66" ${VE}/>`),
  stroke('st-vax', 'Vax', 'Eco', undefined, `<path d="M24 18 Q76 50 24 82 M48 28 Q84 50 48 72 M24 50 L62 50" ${VE}/>`),
  fill('st-sol', 'Sol', 'Fuego', 'concepto', '<polygon points="50,10 62,38 90,50 62,62 50,90 38,62 10,50 38,38"/>'),
  fill('st-san', 'San', 'Eclipse', 'concepto', '<path d="M72 18 A36 36 0 1 0 72 82 A36 36 0 0 1 72 18 Z"/>'),
  fill('st-kral', 'Kral', 'Sello', 'concepto', '<path fill-rule="evenodd" d="M50 10 L90 50 L50 90 L10 50 Z M50 30 L70 50 L50 70 L30 50 Z"/>'),
  fill('st-krik', 'Krik', 'Umbral', 'concepto', '<path fill-rule="evenodd" d="M12 50 Q50 16 88 50 Q50 84 12 50 Z M50 38 A12 12 0 1 0 50 62 A12 12 0 1 0 50 38 Z"/><circle cx="50" cy="50" r="5"/>'),
];

export function createStarterSnapshot(): LibrarySnapshot {
  return {
    glyphs: STARTER_GLYPHS.map((g) => ({ ...g })),
    categories: STARTER_CATEGORIES.map((c) => ({ ...c })),
    rules: STARTER_RULES.map((r) => ({ ...r, when: { ...r.when }, then: { ...r.then } })),
  };
}
