/** Filtro procedural "glow" (energía / neón): doble feGaussianBlur + feMerge con color propio. */
import { numParam, strParam, type SealFilter } from './types';

const f = (n: number): string => Number(n.toFixed(2)).toString();

export const glowFilter: SealFilter = {
  id: 'glow',
  label: 'Energía',
  description: 'Doble halo luminoso estilo neón / energía arcana con color personalizable.',
  suggestedColor: '#e0f2fe',
  params: [
    { type: 'range', key: 'intensity', label: 'Intensidad', min: 1, max: 14, step: 0.5, defaultValue: 6 },
    { type: 'color', key: 'glowColor', label: 'Color del aura', defaultValue: '#38bdf8' },
  ],
  build(params, ctx) {
    const intensity = numParam(params, 'intensity', 6, 0.5, 20);
    const glowColor = strParam(params, 'glowColor', '#38bdf8');
    const size = ctx.layout.config.size;
    const pad = size * 0.15;
    const span = size + pad * 2;
    const near = f(intensity * 0.65);
    const far = f(intensity * 2.1);

    const defs = [
      `<filter id="filter-glow" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="${f(-pad)}" y="${f(-pad)}" width="${f(span)}" height="${f(span)}">`,
      `<feFlood flood-color="${glowColor}" flood-opacity="0.95" result="auraColor"/>`,
      '<feComposite in="auraColor" in2="SourceAlpha" operator="in" result="colored"/>',
      `<feGaussianBlur in="colored" stdDeviation="${near}" result="blurNear"/>`,
      `<feGaussianBlur in="colored" stdDeviation="${far}" result="blurFar"/>`,
      '<feMerge><feMergeNode in="blurFar"/><feMergeNode in="blurNear"/><feMergeNode in="SourceGraphic"/></feMerge>',
      '</filter>',
    ].join('');

    return {
      defs,
      rootFilter: 'url(#filter-glow)',
    };
  },
};
