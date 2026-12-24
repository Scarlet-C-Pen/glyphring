/** Persistencia desacoplada del navegador: interfaz KVStore y repositorio de biblioteca. */
import type { Category, Glyph } from '../types/glyph';
import type { Rule } from '../types/rules';

/** Almacén clave-valor asíncrono (implementado sobre IndexedDB en src/platform/idbStore.ts). */
export interface KVStore {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  del(key: string): Promise<void>;
  clear(): Promise<void>;
}

export interface LibrarySnapshot {
  glyphs: Glyph[];
  categories: Category[];
  rules: Rule[];
}

export const EMPTY_LIBRARY: Readonly<LibrarySnapshot> = {
  glyphs: [],
  categories: [],
  rules: [],
};

const KEYS = {
  glyphs: 'library:glyphs',
  categories: 'library:categories',
  rules: 'library:rules',
  prefs: 'editor:prefs',
} as const;

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** Almacén en memoria para pruebas unitarias o entorno sin IndexedDB. */
export function createMemoryStore(): KVStore {
  const map = new Map<string, unknown>();
  return {
    async get<T>(key: string) {
      const val = map.get(key);
      return val === undefined ? undefined : clone(val as T);
    },
    async set<T>(key: string, value: T) {
      map.set(key, clone(value));
    },
    async del(key: string) {
      map.delete(key);
    },
    async clear() {
      map.clear();
    },
  };
}

export interface LibraryRepo {
  loadLibrary(): Promise<LibrarySnapshot>;
  saveLibrary(snapshot: LibrarySnapshot): Promise<void>;
  loadPrefs<T>(): Promise<T | undefined>;
  savePrefs<T>(prefs: T): Promise<void>;
  clear(): Promise<void>;
}

/** Repositorio tipado para persistir glifos, categorías, reglas y preferencias. */
export function createLibraryRepo(store: KVStore): LibraryRepo {
  return {
    async loadLibrary(): Promise<LibrarySnapshot> {
      const [glyphs, categories, rules] = await Promise.all([
        store.get<Glyph[]>(KEYS.glyphs),
        store.get<Category[]>(KEYS.categories),
        store.get<Rule[]>(KEYS.rules),
      ]);
      return {
        glyphs: Array.isArray(glyphs) ? glyphs : [],
        categories: Array.isArray(categories) ? categories : [],
        rules: Array.isArray(rules) ? rules : [],
      };
    },
    async saveLibrary(snapshot: LibrarySnapshot): Promise<void> {
      await Promise.all([
        store.set(KEYS.glyphs, snapshot.glyphs),
        store.set(KEYS.categories, snapshot.categories),
        store.set(KEYS.rules, snapshot.rules),
      ]);
    },
    loadPrefs<T>() {
      return store.get<T>(KEYS.prefs);
    },
    savePrefs<T>(prefs: T) {
      return store.set(KEYS.prefs, prefs);
    },
    clear() {
      return store.clear();
    },
  };
}
