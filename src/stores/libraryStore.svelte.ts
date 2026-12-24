/** Store reactivo de la biblioteca de glifos, categorías y reglas con persistencia en IndexedDB. */
import type { Category, Glyph } from '../core/types/glyph';
import type { Rule } from '../core/types/rules';
import { createLibraryRepo, mergePack, parsePack, serializePack, type ImportMode } from '../core/storage';
import { createDomMeasurer, createIdbStore, downloadText } from '../platform';
import { importSvgFiles, uid } from './libraryHelpers';
import { createStarterSnapshot } from './starterPack';

const repo = createLibraryRepo(createIdbStore());
const measure = createDomMeasurer();

class LibraryStore {
  glyphs = $state<Glyph[]>([]);
  categories = $state<Category[]>([]);
  rules = $state<Rule[]>([]);
  selectedGlyphId = $state<string | null>(null);
  status = $state<string>('');
  loaded = $state(false);

  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  selectedGlyph = $derived(this.glyphs.find((g) => g.id === this.selectedGlyphId) ?? null);

  async init(): Promise<void> {
    if (this.loaded) return;
    try {
      const snap = await repo.loadLibrary();
      if (snap.glyphs.length === 0 && snap.categories.length === 0 && snap.rules.length === 0) {
        const starter = createStarterSnapshot();
        this.applySnapshot(starter.glyphs, starter.categories, starter.rules);
        this.scheduleSave();
      } else {
        this.applySnapshot(snap.glyphs, snap.categories, snap.rules);
      }
    } catch {
      const starter = createStarterSnapshot();
      this.applySnapshot(starter.glyphs, starter.categories, starter.rules);
    } finally {
      this.loaded = true;
    }
  }

  private applySnapshot(glyphs: Glyph[], categories: Category[], rules: Rule[]): void {
    this.glyphs = glyphs;
    this.categories = categories;
    this.rules = rules;
  }

  private snapshot() {
    return {
      glyphs: $state.snapshot(this.glyphs),
      categories: $state.snapshot(this.categories),
      rules: $state.snapshot(this.rules),
    };
  }

  private scheduleSave(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      void repo.saveLibrary(this.snapshot());
    }, 200);
  }

  async addSvgFiles(files: FileList | File[]): Promise<void> {
    const existing = new Set(this.glyphs.map((g) => g.token.toLowerCase()));
    const { added, errors } = await importSvgFiles(files, existing, measure);
    if (added.length > 0) {
      this.glyphs = [...this.glyphs, ...added];
      this.selectedGlyphId = added[0]!.id;
      this.scheduleSave();
    }
    this.status =
      errors.length > 0
        ? `Importados ${added.length}. Errores: ${errors[0]}`
        : `Importados ${added.length} glifo(s).`;
  }

  updateGlyph(id: string, patch: Partial<Omit<Glyph, 'id' | 'body'>>): void {
    this.glyphs = this.glyphs.map((g) => (g.id === id ? { ...g, ...patch } : g));
    this.scheduleSave();
  }

  removeGlyph(id: string): void {
    this.glyphs = this.glyphs.filter((g) => g.id !== id);
    if (this.selectedGlyphId === id) this.selectedGlyphId = null;
    this.scheduleSave();
  }

  addCategory(label: string, color = '#a78bfa'): void {
    const id = label.trim().toLowerCase().replace(/\s+/g, '-');
    if (!id || this.categories.some((c) => c.id === id)) return;
    this.categories = [...this.categories, { id, label: label.trim(), color }];
    this.scheduleSave();
  }

  addRule(rule: Omit<Rule, 'id'>): void {
    this.rules = [...this.rules, { ...rule, id: uid('rule') }];
    this.scheduleSave();
  }

  updateRule(id: string, patch: Partial<Rule>): void {
    this.rules = this.rules.map((r) => (r.id === id ? { ...r, ...patch } : r));
    this.scheduleSave();
  }

  removeRule(id: string): void {
    this.rules = this.rules.filter((r) => r.id !== id);
    this.scheduleSave();
  }

  exportPack(): void {
    const json = serializePack(this.snapshot(), { name: 'Mi biblioteca GlyphRing' });
    downloadText('glyphring-pack.json', json, 'application/json');
    this.status = 'Paquete .json exportado.';
  }

  importPackText(json: string, mode: ImportMode): void {
    const res = mergePack(this.snapshot(), parsePack(json), mode);
    this.applySnapshot(res.snapshot.glyphs, res.snapshot.categories, res.snapshot.rules);
    this.selectedGlyphId = null;
    this.scheduleSave();
    const skipped = res.skippedTokens.length ? ` (${res.skippedTokens.length} duplicados omitidos)` : '';
    this.status = `Paquete importado: +${res.addedGlyphs} glifos, +${res.addedRules} reglas${skipped}.`;
  }

  async loadDemoPack(): Promise<void> {
    try {
      const res = await fetch('./demo-pack.json');
      if (!res.ok) throw new Error('No se pudo leer demo-pack.json');
      const text = await res.text();
      this.importPackText(text, 'replace');
      this.status = 'Pack de demostración (12 glifos) cargado.';
    } catch {
      const s = createStarterSnapshot();
      this.applySnapshot(s.glyphs, s.categories, s.rules);
      this.selectedGlyphId = null;
      this.scheduleSave();
      this.status = 'Paquete de demostración cargado.';
    }
  }

  clearAll(): void {
    this.applySnapshot([], [], []);
    this.selectedGlyphId = null;
    this.scheduleSave();
    this.status = 'Biblioteca vaciada.';
  }
}

export const libraryStore = new LibraryStore();
