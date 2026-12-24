/** Filtro procedural "chalk" (tiza): bordes rotos + grano poroso sobre superficie oscura. */
import { numParam, type SealFilter } from './types';

const f = (n: number): string => Number(n.toFixed(3)).toString();

export const chalkFilter: SealFilter = {
  id: 'chalk',
  label: 'Tiza',
  description: 'Bordes rotos y grano poroso simulando tiza sobre piedra o pizarra.',
  suggestedColor: '#f4f4f5',
  params: [
    { type: 'range', key: 'roughness', label: 'Rugosidad', min: 1, max: 10, step: 0.5, defaultValue: 4.5 },
    { type: 'range', key: 'grain', label: 'Grano', min: 0.1, max: 1, step: 0.05, defaultValue: 0.55 },
  ],
  build(params, ctx) {
    const roughness = numParam(params, 'roughness', 4.5, 0.5, 12);
    const grain = numParam(params, 'grain', 0.55, 0.05, 1);
    const size = ctx.layout.config.size;
    const pad = size * 0.1;
    const span = size + pad * 2;
    const seed = Math.abs(Math.trunc(ctx.seed)) % 10000;
    // Contraste del grano: a mayor `grain`, más porosidad deja pasar el canal alfa
    const slope = f(1.2 + grain * 1.8);
    const intercept = f(-0.15 - grain * 0.55);

    const defs = [
      `<filter id="filter-chalk" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="${f(-pad)}" y="${f(-pad)}" width="${f(span)}" height="${f(span)}">`,
      `<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="${seed}" result="edgeNoise"/>`,
      `<feDisplacementMap in="SourceGraphic" in2="edgeNoise" scale="${f(roughness)}" xChannelSelector="R" yChannelSelector="G" result="roughened"/>`,
      `<feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="${seed + 17}" result="grainNoise"/>`,
      `<feColorMatrix in="grainNoise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${slope} ${intercept}" result="grainMask"/>`,
      '<feComposite in="roughened" in2="grainMask" operator="in"/>',
      '</filter>',
    ].join('');

    return {
      defs,
      rootFilter: 'url(#filter-chalk)',
    };
  },
};
