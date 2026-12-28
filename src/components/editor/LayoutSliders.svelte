<script lang="ts">
  import type { CompoundMode, Direction, LayoutConfig, RadialOrder } from '../../core/types/layout';
  import { GLYPH_SIZE_RANGE, OUTER_RADIUS_RANGE } from '../../core/layout';
  import { editorStore } from '../../stores/editorStore.svelte';

  const cfg = $derived(editorStore.layoutConfig);

  const MODES: { id: CompoundMode; label: string }[] = [
    { id: 'radial', label: 'Radial' },
    { id: 'cluster', label: 'Racimo' },
    { id: 'arc', label: 'Arco' },
  ];

  type SliderKey = 'maxPerRing' | 'outerRadius' | 'glyphSize' | 'ringGap' | 'startAngle';
  const SLIDERS: { key: SliderKey; label: string; min: number; max: number; step: number; unit: string }[] = [
    { key: 'maxPerRing', label: 'Máx. nodos por anillo', min: 8, max: 20, step: 1, unit: '' },
    { key: 'outerRadius', label: 'Radio base', min: OUTER_RADIUS_RANGE.min, max: OUTER_RADIUS_RANGE.max, step: 10, unit: 'px' },
    { key: 'glyphSize', label: 'Tamaño de glifo', min: GLYPH_SIZE_RANGE.min, max: GLYPH_SIZE_RANGE.max, step: 2, unit: 'px' },
    { key: 'ringGap', label: 'Separación entre anillos', min: 60, max: 160, step: 5, unit: 'px' },
    { key: 'startAngle', label: 'Ángulo inicial (-90° = 12h)', min: -180, max: 180, step: 15, unit: '°' },
  ];

  function setNum(key: SliderKey, val: number) {
    editorStore.patchLayout({ [key]: val } as Partial<LayoutConfig>);
  }
</script>

<section class="flex flex-col gap-3 border-t border-neutral-800 pt-3 text-xs">
  <h3 class="font-semibold tracking-wide text-neutral-200 uppercase">Geometría y Anillado</h3>

  <div class="flex flex-col gap-1">
    <span class="text-[11px] text-neutral-400">Modo de compuestos</span>
    <div class="grid grid-cols-3 gap-1">
      {#each MODES as m (m.id)}
        <button
          type="button"
          onclick={() => editorStore.patchLayout({ compoundMode: m.id })}
          class="rounded-md border px-2 py-1 text-xs transition {cfg.compoundMode === m.id
            ? 'border-violet-500 bg-violet-500/20 text-violet-200'
            : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-600'}"
        >
          {m.label}
        </button>
      {/each}
    </div>
  </div>

  {#if cfg.compoundMode === 'radial'}
    <label class="flex items-center justify-between text-[11px] text-neutral-300">
      <span>Orden radial</span>
      <select
        value={cfg.radialOrder}
        onchange={(e) => editorStore.patchLayout({ radialOrder: e.currentTarget.value as RadialOrder })}
        class="rounded border border-neutral-700 bg-neutral-950 px-2 py-0.5 text-neutral-200"
      >
        <option value="inward">Borde → centro</option>
        <option value="outward">Centro → borde</option>
      </select>
    </label>
  {/if}

  {#each SLIDERS as s (s.key)}
    <label class="flex flex-col gap-1">
      <div class="flex justify-between text-[11px]">
        <span class="text-neutral-400">{s.label}</span>
        <span class="font-mono text-neutral-200">{cfg[s.key]}{s.unit}</span>
      </div>
      <input
        type="range" min={s.min} max={s.max} step={s.step} value={cfg[s.key]}
        oninput={(e) => setNum(s.key, Number(e.currentTarget.value))}
        class="accent-violet-500"
      />
    </label>
  {/each}

  <div class="grid grid-cols-2 gap-2 text-[11px] text-neutral-300">
    <label class="flex items-center gap-1.5">
      <input
        type="checkbox" checked={cfg.rotateGlyphs}
        onchange={(e) => editorStore.patchLayout({ rotateGlyphs: e.currentTarget.checked })}
        class="accent-violet-500"
      />
      <span>Rotar glifos</span>
    </label>
    <label class="flex items-center gap-1.5">
      <input
        type="checkbox" checked={cfg.showGuides}
        onchange={(e) => editorStore.patchLayout({ showGuides: e.currentTarget.checked })}
        class="accent-violet-500"
      />
      <span>Mostrar guías</span>
    </label>
    <label class="col-span-2 flex items-center gap-1.5">
      <input
        type="checkbox" checked={cfg.showInnerRings}
        onchange={(e) => editorStore.patchLayout({ showInnerRings: e.currentTarget.checked })}
        class="accent-violet-500"
      />
      <span>Anillos interiores</span>
    </label>
  </div>

  <label class="flex items-center justify-between text-[11px] text-neutral-300">
    <span>Sentido de lectura</span>
    <select
      value={cfg.direction}
      onchange={(e) => editorStore.patchLayout({ direction: e.currentTarget.value as Direction })}
      class="rounded border border-neutral-700 bg-neutral-950 px-2 py-0.5 text-neutral-200"
    >
      <option value="cw">Horario</option>
      <option value="ccw">Antihorario</option>
    </select>
  </label>
</section>
