/** Filtro "clean": vector puro y nítido, sin procesamiento en <defs>. */
import type { SealFilter } from './types';

export const cleanFilter: SealFilter = {
  id: 'clean',
  label: 'Limpio',
  description: 'Vector puro y nítido, sin textura procedural.',
  params: [],
  build() {
    return {};
  },
};
