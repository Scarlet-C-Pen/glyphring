/** Utilidades puras de apoyo para libraryStore (IDs, nombres de token e importación de SVGs). */
import type { Glyph } from '../core/types/glyph';
import { normalizeSvg, type MeasureFn } from '../core/svg';

export function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

/** Limpia un nombre de archivo `.svg` para obtener un token válido sin espacios ni guiones. */
export function tokenFromFilename(filename: string): string {
  const base = filename.replace(/\.svg$/i, '').trim();
  const clean = base.replace(/[\s-]+/g, '_').replace(/[^\p{L}\p{N}_]/gu, '');
  return clean || 'Glifo';
}

/** Genera un token único añadiendo sufijo numérico si ya existe. */
export function uniqueToken(desired: string, existing: ReadonlySet<string>): string {
  let candidate = desired;
  let n = 2;
  while (existing.has(candidate.toLowerCase())) {
    candidate = `${desired}${n++}`;
  }
  return candidate;
}

export interface BatchImportResult {
  added: Glyph[];
  errors: string[];
}

/** Lee y normaliza una lista de archivos `.svg` en lote. */
export async function importSvgFiles(
  files: FileList | File[],
  existingTokens: ReadonlySet<string>,
  measure?: MeasureFn,
): Promise<BatchImportResult> {
  const seen = new Set(existingTokens);
  const added: Glyph[] = [];
  const errors: string[] = [];

  for (const file of Array.from(files)) {
    try {
      const text = await file.text();
      const normalized = normalizeSvg(text, measure ? { measure } : {});
      const baseToken = tokenFromFilename(file.name);
      const token = uniqueToken(baseToken, seen);
      seen.add(token.toLowerCase());
      added.push({
        id: uid('g'),
        token,
        name: file.name.replace(/\.svg$/i, ''),
        kind: normalized.kind,
        body: normalized.body,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al procesar SVG';
      errors.push(`${file.name}: ${msg}`);
    }
  }

  return { added, errors };
}
