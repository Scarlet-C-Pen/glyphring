/** Implementación de KVStore sobre IndexedDB para persistencia 100 % offline. */
import type { KVStore } from '../core/storage/db';

const DEFAULT_DB = 'glyphring-db';
const STORE_NAME = 'kv';
const VERSION = 1;

function openDb(dbName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IndexedDB.'));
  });
}

function runTx<T>(
  dbPromise: Promise<IDBDatabase>,
  mode: IDBTransactionMode,
  op: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return dbPromise.then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, mode);
        const req = op(tx.objectStore(STORE_NAME));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Error en operación de IndexedDB.'));
      }),
  );
}

/** Crea un KVStore respaldado por IndexedDB. */
export function createIdbStore(dbName = DEFAULT_DB): KVStore {
  let dbPromise: Promise<IDBDatabase> | null = null;
  const db = () => (dbPromise ??= openDb(dbName));

  return {
    async get<T>(key: string) {
      return runTx<T | undefined>(db(), 'readonly', (s) => s.get(key) as IDBRequest<T | undefined>);
    },
    async set<T>(key: string, value: T) {
      await runTx(db(), 'readwrite', (s) => s.put(value, key));
    },
    async del(key: string) {
      await runTx(db(), 'readwrite', (s) => s.delete(key));
    },
    async clear() {
      await runTx(db(), 'readwrite', (s) => s.clear());
    },
  };
}
