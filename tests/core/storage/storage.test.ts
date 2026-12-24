import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import demoPack from '../../../public/demo-pack.json';
import { parse } from '../../../src/core/parser';
import { CHANT, LIBRARY, RULES } from '../../fixtures/library';
import {
  createLibraryRepo,
  createMemoryStore,
  mergePack,
  parsePack,
  serializePack,
  type LibrarySnapshot,
} from '../../../src/core/storage';
import { createIdbStore } from '../../../src/platform/idbStore';

const SAMPLE: LibrarySnapshot = {
  glyphs: LIBRARY.slice(0, 4),
  categories: [
    { id: 'sujeto', label: 'Sujeto', color: '#38bdf8' },
    { id: 'verbo', label: 'Verbo', color: '#f472b6' },
  ],
  rules: RULES,
};

describe('core/storage · repo (memory + IndexedDB)', () => {
  it('guarda, carga y limpia la biblioteca en memoria', async () => {
    const repo = createLibraryRepo(createMemoryStore());
    expect(await repo.loadLibrary()).toEqual({ glyphs: [], categories: [], rules: [] });

    await repo.saveLibrary(SAMPLE);
    expect(await repo.loadLibrary()).toEqual(SAMPLE);

    await repo.savePrefs({ chant: 'Vek-Krat', filter: 'chalk' });
    expect(await repo.loadPrefs()).toEqual({ chant: 'Vek-Krat', filter: 'chalk' });

    await repo.clear();
    expect(await repo.loadLibrary()).toEqual({ glyphs: [], categories: [], rules: [] });
  });

  it('persiste correctamente sobre IndexedDB (fake-indexeddb)', async () => {
    const dbName = `glyphring-test-${Date.now()}`;
    const repo1 = createLibraryRepo(createIdbStore(dbName));
    await repo1.saveLibrary(SAMPLE);
    await repo1.savePrefs({ seed: 77 });

    // Simula recarga del navegador abriendo una nueva instancia del almacén
    const repo2 = createLibraryRepo(createIdbStore(dbName));
    expect(await repo2.loadLibrary()).toEqual(SAMPLE);
    expect(await repo2.loadPrefs()).toEqual({ seed: 77 });
  });
});

describe('core/storage · packIO', () => {
  it('serializa y parsea un paquete .json manteniendo todos los datos', () => {
    const json = serializePack(SAMPLE, { name: 'Grimorio Base', author: 'Test' });
    const pack = parsePack(json);
    expect(pack.format).toBe('glyphring-pack');
    expect(pack.version).toBe(1);
    expect(pack.glyphs).toEqual(SAMPLE.glyphs);
    expect(pack.categories).toEqual(SAMPLE.categories);
    expect(pack.rules).toEqual(SAMPLE.rules);
    expect(pack.meta?.name).toBe('Grimorio Base');
  });

  it('rechaza JSON corrupto, formato desconocido o versión no soportada', () => {
    expect(() => parsePack('{mal')).toThrow('JSON válido');
    expect(() => parsePack('{"format":"otro","version":1}')).toThrow('Formato de paquete');
    expect(() => parsePack('{"format":"glyphring-pack","version":99,"glyphs":[],"categories":[],"rules":[]}')).toThrow('Versión');
    expect(() =>
      parsePack(JSON.stringify({
        format: 'glyphring-pack', version: 1,
        glyphs: [{ id: '1', token: 'A', name: 'A', kind: 'invalido', body: '<g/>' }],
        categories: [], rules: [],
      })),
    ).toThrow('Tipo de glifo');
  });

  it('mergePack fusiona evitando tokens duplicados y replace sustituye todo', () => {
    const incoming = parsePack(
      serializePack({
        glyphs: [
          { ...LIBRARY[0]!, token: 'vek' }, // duplicado case-insensitive de "Vek"
          LIBRARY[5]!,
        ],
        categories: [{ id: 'negacion', label: 'Negación' }],
        rules: [RULES[0]!],
      }),
    );

    const merged = mergePack(SAMPLE, incoming, 'merge');
    expect(merged.addedGlyphs).toBe(1);
    expect(merged.skippedTokens).toEqual(['vek']);
    expect(merged.addedCategories).toBe(1);
    expect(merged.addedRules).toBe(0);
    expect(merged.snapshot.glyphs).toHaveLength(SAMPLE.glyphs.length + 1);

    const replaced = mergePack(SAMPLE, incoming, 'replace');
    expect(replaced.snapshot.glyphs).toHaveLength(2);
    expect(replaced.skippedTokens).toEqual([]);
  });

  it('public/demo-pack.json cumple el esquema GlyphPack con 12 glifos (stroke y fill) y resuelve todo el cántico demo', () => {
    const pack = parsePack(JSON.stringify(demoPack));
    expect(pack.glyphs).toHaveLength(12);
    expect(pack.glyphs.some((g) => g.kind === 'stroke')).toBe(true);
    expect(pack.glyphs.some((g) => g.kind === 'fill')).toBe(true);
    expect(pack.categories.length).toBeGreaterThanOrEqual(5);
    expect(pack.rules).toHaveLength(2);
    const ast = parse(CHANT, pack.glyphs, pack.rules);
    expect(ast.diagnostics).toEqual([]);
    const san = pack.glyphs.find((g) => g.token === 'San');
    expect(san?.body).toContain('A36 36 0 1 0 72 82 A36 36 0 0 1 72 18');
  });
});
