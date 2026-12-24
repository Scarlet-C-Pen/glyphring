/** Serialización, parseo y fusión de paquetes portables (.json). */
import type { Glyph, GlyphPack, PackMeta } from '../types/glyph';
import type { LibrarySnapshot } from './db';
import { isRecord, validateCategory, validateGlyph, validateRule } from './packValidate';

export type ImportMode = 'merge' | 'replace';

export interface MergeResult {
  snapshot: LibrarySnapshot;
  addedGlyphs: number;
  skippedTokens: string[];
  addedCategories: number;
  addedRules: number;
}

/** Serializa una biblioteca completa al formato portable `.json`. */
export function serializePack(snapshot: LibrarySnapshot, meta?: PackMeta): string {
  const pack: GlyphPack = {
    format: 'glyphring-pack',
    version: 1,
    glyphs: snapshot.glyphs,
    categories: snapshot.categories,
    rules: snapshot.rules,
    ...(meta ? { meta: { ...meta, createdAt: meta.createdAt ?? new Date().toISOString() } } : {}),
  };
  return JSON.stringify(pack, null, 2);
}

/** Parsea y valida un archivo `.json` de paquete GlyphRing. */
export function parsePack(json: string): GlyphPack {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('El archivo no contiene JSON válido.');
  }
  if (!isRecord(raw) || raw.format !== 'glyphring-pack') {
    throw new Error('Formato de paquete no reconocido (se esperaba "glyphring-pack").');
  }
  if (raw.version !== 1) {
    throw new Error(`Versión de paquete no soportada: ${String(raw.version)}.`);
  }
  if (!Array.isArray(raw.glyphs) || !Array.isArray(raw.categories) || !Array.isArray(raw.rules)) {
    throw new Error('El paquete debe incluir listas de glyphs, categories y rules.');
  }

  return {
    format: 'glyphring-pack',
    version: 1,
    glyphs: raw.glyphs.map(validateGlyph),
    categories: raw.categories.map(validateCategory),
    rules: raw.rules.map(validateRule),
    ...(isRecord(raw.meta) ? { meta: raw.meta as PackMeta } : {}),
  };
}

/** Fusiona o reemplaza una biblioteca con un paquete importado, detectando tokens duplicados. */
export function mergePack(
  current: LibrarySnapshot,
  incoming: GlyphPack,
  mode: ImportMode,
): MergeResult {
  if (mode === 'replace') {
    return {
      snapshot: {
        glyphs: [...incoming.glyphs],
        categories: [...incoming.categories],
        rules: [...incoming.rules],
      },
      addedGlyphs: incoming.glyphs.length,
      skippedTokens: [],
      addedCategories: incoming.categories.length,
      addedRules: incoming.rules.length,
    };
  }

  const seenTokens = new Set(current.glyphs.map((g) => g.token.toLowerCase()));
  const skippedTokens: string[] = [];
  const addedGlyphs: Glyph[] = [];
  for (const g of incoming.glyphs) {
    const k = g.token.toLowerCase();
    if (seenTokens.has(k)) skippedTokens.push(g.token);
    else {
      seenTokens.add(k);
      addedGlyphs.push(g);
    }
  }

  const seenCat = new Set(current.categories.map((c) => c.id));
  const addedCategories = incoming.categories.filter((c) => !seenCat.has(c.id));

  const seenRule = new Set(current.rules.map((r) => r.id));
  const addedRules = incoming.rules.filter((r) => !seenRule.has(r.id));

  return {
    snapshot: {
      glyphs: [...current.glyphs, ...addedGlyphs],
      categories: [...current.categories, ...addedCategories],
      rules: [...current.rules, ...addedRules],
    },
    addedGlyphs: addedGlyphs.length,
    skippedTokens,
    addedCategories: addedCategories.length,
    addedRules: addedRules.length,
  };
}
