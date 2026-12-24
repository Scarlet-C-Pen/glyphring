/** Tipos comunes para el motor de texturas y filtros procedurales. */
import type { SealLayout } from '../types/layout';
import type { FilterPayload } from '../svg/assembler';

export type FilterId = 'clean' | 'chalk' | 'blood' | 'glow';

export type FilterParamValue = number | string | boolean;
export type FilterParams = Record<string, FilterParamValue>;

export interface RangeParamSpec {
  type: 'range';
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface ColorParamSpec {
  type: 'color';
  key: string;
  label: string;
  defaultValue: string;
}

export type FilterParamSpec = RangeParamSpec | ColorParamSpec;

export interface FilterContext {
  /** Layout actual (usado para dimensiones del viewBox y puntos de escurrimiento). */
  layout: SealLayout;
  /** Semilla determinista para ruido y escurrimientos reproducibles. */
  seed: number;
  /** Color base del sello elegido por el usuario. */
  color: string;
}

export interface SealFilter {
  id: FilterId;
  label: string;
  description: string;
  /** Color sugerido en la UI al activar esta estética (opcional). */
  suggestedColor?: string;
  params: readonly FilterParamSpec[];
  build(params: FilterParams, ctx: FilterContext): FilterPayload;
}

/** Lee un parámetro numérico acotado a [min, max], con valor por defecto. */
export function numParam(
  params: FilterParams,
  key: string,
  fallback: number,
  min = -Infinity,
  max = Infinity,
): number {
  const v = params[key];
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.min(max, Math.max(min, n));
}

/** Lee un parámetro de color, con valor por defecto. */
export function strParam(params: FilterParams, key: string, fallback: string): string {
  const v = params[key];
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : fallback;
}

/** Devuelve los valores por defecto de los parámetros de un filtro. */
export function defaultFilterParams(filter: SealFilter): FilterParams {
  const out: FilterParams = {};
  for (const spec of filter.params) out[spec.key] = spec.defaultValue;
  return out;
}
