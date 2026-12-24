/** Registro central de filtros procedurales disponibles. */
import type { FilterPayload } from '../svg/assembler';
import { cleanFilter } from './clean';
import { chalkFilter } from './chalk';
import { bloodFilter } from './blood';
import { glowFilter } from './glow';
import type { FilterContext, FilterId, FilterParams, SealFilter } from './types';

export const FILTERS: readonly SealFilter[] = [
  cleanFilter,
  chalkFilter,
  bloodFilter,
  glowFilter,
];

const FILTER_MAP = new Map<FilterId, SealFilter>(FILTERS.map((fl) => [fl.id, fl]));

export function getFilter(id: FilterId): SealFilter {
  return FILTER_MAP.get(id) ?? cleanFilter;
}

/** Construye el FilterPayload listo para pasar a `assembleSeal`. */
export function buildFilterPayload(
  id: FilterId,
  params: FilterParams,
  ctx: FilterContext,
): FilterPayload {
  return getFilter(id).build(params, ctx);
}

export { cleanFilter, chalkFilter, bloodFilter, glowFilter };
export { createRng, randRange } from './random';
export { defaultFilterParams, numParam, strParam } from './types';
export type {
  FilterId,
  FilterParams,
  FilterParamSpec,
  FilterParamValue,
  FilterContext,
  SealFilter,
} from './types';
