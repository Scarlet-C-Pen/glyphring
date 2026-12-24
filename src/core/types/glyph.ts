import type { Rule } from './rules';

/** Un glifo es de trazo puro o de relleno; determina cómo se controla su grosor. */
export type GlyphKind = 'stroke' | 'fill';

export interface Glyph {
  id: string;
  /** Token textual usado en el cántico (p. ej. "Vek"). */
  token: string;
  name: string;
  /** Categoría opcional definida por el usuario (sujeto, verbo, negacion...). */
  category?: string;
  kind: GlyphKind;
  /** Contenido SVG interno ya normalizado a viewBox 0 0 100 100 y currentColor. */
  body: string;
}

export interface Category {
  id: string;
  label: string;
  color?: string;
}

export interface PackMeta {
  name?: string;
  author?: string;
  description?: string;
  createdAt?: string;
}

/** Paquete portable (.json) con toda la biblioteca y sus reglas. */
export interface GlyphPack {
  format: 'glyphring-pack';
  version: 1;
  glyphs: Glyph[];
  categories: Category[];
  rules: Rule[];
  meta?: PackMeta;
}
