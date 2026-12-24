/** Store reactivo del editor: cántico, layout, estética, vista previa SVG y exportación. */
import type { LayoutConfig } from '../core/types/layout';
import { parse } from '../core/parser';
import { DEFAULT_LAYOUT, layoutSeal } from '../core/layout';
import { assembleSeal, DEFAULT_RENDER_STYLE, type SvgRenderStyle } from '../core/svg';
import {
  buildFilterPayload,
  defaultFilterParams,
  FILTERS,
  getFilter,
  type FilterId,
  type FilterParams,
  type FilterParamValue,
} from '../core/filters';
import { exportToPng, prepareSvgForExport, type PngResolution } from '../core/export';
import { createCanvasRasterizer, downloadBlob, downloadText } from '../platform';
import { libraryStore } from './libraryStore.svelte';
import { STARTER_CHANT } from './starterPack';

const rasterizer = createCanvasRasterizer();

function initialFilterParams(): Record<FilterId, FilterParams> {
  const out = {} as Record<FilterId, FilterParams>;
  for (const fl of FILTERS) out[fl.id] = defaultFilterParams(fl);
  return out;
}

class EditorStore {
  chant = $state<string>(STARTER_CHANT);
  layoutConfig = $state<LayoutConfig>({ ...DEFAULT_LAYOUT });
  style = $state<SvgRenderStyle>({ ...DEFAULT_RENDER_STYLE });
  filterId = $state<FilterId>('clean');
  filterParams = $state<Record<FilterId, FilterParams>>(initialFilterParams());
  seed = $state<number>(42);
  exporting = $state<boolean>(false);
  exportError = $state<string>('');

  ast = $derived(parse(this.chant, libraryStore.glyphs, libraryStore.rules));
  layout = $derived(layoutSeal(this.ast, this.layoutConfig));
  activeFilter = $derived(getFilter(this.filterId));
  activeFilterParams = $derived(this.filterParams[this.filterId]);

  filterPayload = $derived(
    buildFilterPayload(this.filterId, this.activeFilterParams, {
      layout: this.layout,
      seed: this.seed,
      color: this.style.color,
    }),
  );

  svgString = $derived(
    assembleSeal(this.layout, this.ast, libraryStore.glyphs, this.style, this.filterPayload),
  );

  appendToken(token: string, asCompound = false): void {
    const trimmed = this.chant.trimEnd();
    if (!trimmed) {
      this.chant = token;
      return;
    }
    this.chant = asCompound ? `${trimmed}-${token}` : `${trimmed} ${token}`;
  }

  patchLayout(patch: Partial<LayoutConfig>): void {
    this.layoutConfig = { ...this.layoutConfig, ...patch };
  }

  patchStyle(patch: Partial<SvgRenderStyle>): void {
    this.style = { ...this.style, ...patch };
  }

  setFilter(id: FilterId): void {
    this.filterId = id;
    const suggested = getFilter(id).suggestedColor;
    if (suggested) this.style = { ...this.style, color: suggested };
  }

  setFilterParam(key: string, value: FilterParamValue): void {
    this.filterParams = {
      ...this.filterParams,
      [this.filterId]: { ...this.filterParams[this.filterId], [key]: value },
    };
  }

  rerollSeed(): void {
    this.seed = Math.floor(Math.random() * 99999) + 1;
  }

  exportSvg(includeFilters: boolean): void {
    const out = prepareSvgForExport(this.svgString, {
      includeFilters,
      resolveColor: this.style.color,
      width: this.layoutConfig.size,
      height: this.layoutConfig.size,
    });
    const suffix = includeFilters ? this.filterId : 'clean';
    downloadText(`glyphring-${suffix}.svg`, out, 'image/svg+xml');
  }

  async exportPng(resolution: PngResolution): Promise<void> {
    this.exporting = true;
    this.exportError = '';
    try {
      const blob = await exportToPng(
        this.svgString,
        { resolution, resolveColor: this.style.color },
        rasterizer,
      );
      downloadBlob(`glyphring-${this.filterId}-${resolution}px.png`, blob);
    } catch (err) {
      this.exportError = err instanceof Error ? err.message : 'Error al exportar PNG.';
    } finally {
      this.exporting = false;
    }
  }
}

export const editorStore = new EditorStore();
