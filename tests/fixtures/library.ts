import type { Glyph } from '../../src/core/types/glyph';
import type { Rule } from '../../src/core/types/rules';

const g = (token: string, category?: string): Glyph => ({
  id: `g-${token.toLowerCase()}`,
  token,
  name: token,
  kind: 'stroke',
  body: '<circle cx="50" cy="50" r="40"/>',
  ...(category ? { category } : {}),
});

/** "Krik" queda fuera a propósito para probar tokens desconocidos. */
export const LIBRARY: Glyph[] = [
  g('Vek', 'sujeto'),
  g('Vok', 'sujeto'),
  g('Krat', 'verbo'),
  g('Lum', 'verbo'),
  g('Zek', 'negacion'),
  g('Ka', 'negacion'),
  g('Te', 'conector'),
  g('Sol', 'concepto'),
  g('San', 'concepto'),
  g('Kral', 'concepto'),
  g('Vax'),
];

export const RULES: Rule[] = [
  {
    id: 'neg-sujeto',
    enabled: true,
    when: { category: 'negacion', next: { category: 'sujeto' } },
    then: { target: 'ring:outer', modifier: 'inverted-spikes' },
  },
  {
    id: 'neg-verbo',
    enabled: true,
    when: { category: 'negacion', next: { category: 'verbo' } },
    then: { target: 'next', modifier: 'diagonal-slash' },
  },
];

export const CHANT = 'Vek-Krat Zek Vek-Sol-San-Kral-Vax Te Vok-Sol Ka Lum-Krik';
