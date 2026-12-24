/** Filtro procedural "blood" (sangre): bordes orgánicos, volumen líquido, brillo y escurrimientos. */
import type { SealLayout } from '../types/layout';
import { createRng, randRange } from './random';
import { numParam, strParam, type SealFilter } from './types';

const f = (n: number): string => Number(n.toFixed(2)).toString();

/** Genera trazos verticales de escurrimiento anclados a las coordenadas reales de los glifos. */
function buildDrips(layout: SealLayout, count: number, seed: number): string {
  if (count <= 0 || layout.placements.length === 0) return '';
  const rng = createRng(seed ^ 0x9e3779b9);
  const paths: string[] = [];

  for (let i = 0; i < count; i++) {
    const p = layout.placements[Math.floor(rng() * layout.placements.length)]!;
    const startX = p.x + randRange(rng, -p.size * 0.22, p.size * 0.22);
    const startY = p.y + randRange(rng, 0, p.size * 0.32);
    const length = randRange(rng, 22, 115);
    const width = randRange(rng, 1.4, 3.6);
    const endY = Math.min(layout.config.size - 12, startY + length);
    const dropR = width * randRange(rng, 1.15, 1.65);

    paths.push(
      `<path d="M${f(startX)} ${f(startY)} L${f(startX)} ${f(endY)}" stroke="currentColor" stroke-width="${f(width)}" stroke-linecap="round"/>`,
      `<circle cx="${f(startX)}" cy="${f(endY)}" r="${f(dropR)}" fill="currentColor" stroke="none"/>`,
    );
  }
  return paths.join('');
}

export const bloodFilter: SealFilter = {
  id: 'blood',
  label: 'Sangre',
  description: 'Bordes orgánicos, acumulación líquida carmesí, brillo húmedo y escurrimientos.',
  suggestedColor: '#991b1b',
  params: [
    { type: 'range', key: 'viscosity', label: 'Viscosidad', min: 0.5, max: 5, step: 0.25, defaultValue: 2 },
    { type: 'range', key: 'gloss', label: 'Brillo húmedo', min: 0, max: 1.5, step: 0.1, defaultValue: 0.65 },
    { type: 'range', key: 'drips', label: 'Escurrimientos', min: 0, max: 24, step: 1, defaultValue: 8 },
    { type: 'color', key: 'tint', label: 'Tono carmesí', defaultValue: '#881313' },
  ],
  build(params, ctx) {
    const viscosity = numParam(params, 'viscosity', 2, 0.2, 6);
    const gloss = numParam(params, 'gloss', 0.65, 0, 2);
    const drips = Math.round(numParam(params, 'drips', 8, 0, 40));
    const tint = strParam(params, 'tint', '#881313');
    const size = ctx.layout.config.size;
    const pad = size * 0.1;
    const span = size + pad * 2;
    const seed = Math.abs(Math.trunc(ctx.seed)) % 10000;

    const defs = [
      `<filter id="filter-blood" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="${f(-pad)}" y="${f(-pad)}" width="${f(span)}" height="${f(span)}">`,
      `<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="${seed}" result="organic"/>`,
      `<feDisplacementMap in="SourceGraphic" in2="organic" scale="${f(viscosity * 2.2)}" xChannelSelector="R" yChannelSelector="G" result="warped"/>`,
      `<feMorphology in="warped" operator="dilate" radius="${f(viscosity * 0.45)}" result="pooled"/>`,
      `<feFlood flood-color="${tint}" result="crimson"/>`,
      '<feComposite in="crimson" in2="pooled" operator="in" result="tinted"/>',
      `<feGaussianBlur in="pooled" stdDeviation="1.4" result="bump"/>`,
      `<feSpecularLighting in="bump" surfaceScale="3" specularConstant="${f(gloss)}" specularExponent="22" lighting-color="#fca5a5" result="spec"><fePointLight x="${f(size * 0.35)}" y="${f(size * 0.22)}" z="220"/></feSpecularLighting>`,
      '<feComposite in="spec" in2="pooled" operator="in" result="specMask"/>',
      '<feComposite in="tinted" in2="specMask" operator="arithmetic" k1="0" k2="1" k3="0.7" k4="0"/>',
      '</filter>',
    ].join('');

    const overlay = buildDrips(ctx.layout, drips, ctx.seed);
    return {
      defs,
      rootFilter: 'url(#filter-blood)',
      ...(overlay ? { overlay } : {}),
    };
  },
};
