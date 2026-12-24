<script lang="ts">
  import type { CompoundMode, Direction, RadialOrder } from '../../core/types/layout';
  import { editorStore } from '../../stores/editorStore.svelte';

  const cfg = $derived(editorStore.layoutConfig);

  const MODES: { id: CompoundMode; label: string }[] = [
    { id: 'radial', label: 'Radial' },
    { id: 'cluster', label: 'Racimo' },
    { id: 'arc', label: 'Arco' },
  ];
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

  <label class="flex flex-col gap-1">
    <div class="flex justify-between text-[11px]">
      <span class="text-neutral-400">Máx. nodos por anillo</span>
      <span class="font-mono text-neutral-200">{cfg.maxPerRing}</span>
    </div>
    <input
      type="range" min="8" max="20" step="1" value={cfg.maxPerRing}
      oninput={(e) => editorStore.patchLayout({ maxPerRing: Number(e.currentTarget.value) })}
      class="accent-violet-500"
    />
  </label>

  <label class="flex flex-col gap-1">
    <div class="flex justify-between text-[11px]">
      <span class="text-neutral-400">Tamaño de glifo</span>
      <span class="font-mono text-neutral-200">{cfg.glyphSize}px</span>
    </div>
    <input
      type="range" min="36" max="120" step="2" value={cfg.glyphSize}
      oninput={(e) => editorStore.patchLayout({ glyphSize: Number(e.currentTarget.value) })}
      class="accent-violet-500"
    />
  </label>

  <label class="flex flex-col gap-1">
    <div class="flex justify-between text-[11px]">
      <span class="text-neutral-400">Separación entre anillos</span>
      <span class="font-mono text-neutral-200">{cfg.ringGap}px</span>
    </div>
    <input
      type="range" min="60" max="160" step="5" value={cfg.ringGap}
      oninput={(e) => editorStore.patchLayout({ ringGap: Number(e.currentTarget.value) })}
      class="accent-violet-500"
    />
  </label>

  <label class="flex flex-col gap-1">
    <div class="flex justify-between text-[11px]">
      <span class="text-neutral-400">Ángulo inicial (-90° = 12h)</span>
      <span class="font-mono text-neutral-200">{cfg.startAngle}°</span>
    </div>
    <input
      type="range" min="-180" max="180" step="15" value={cfg.startAngle}
      oninput={(e) => editorStore.patchLayout({ startAngle: Number(e.currentTarget.value) })}
      class="accent-violet-500"
    />
  </label>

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
