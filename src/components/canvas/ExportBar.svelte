<script lang="ts">
  import { editorStore } from '../../stores/editorStore.svelte';
</script>

<div class="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 bg-neutral-900/80 px-4 py-2.5 text-xs">
  <div class="flex items-center gap-3 text-[11px] text-neutral-400">
    <span>Estilo: <strong class="text-neutral-200">{editorStore.activeFilter.label}</strong></span>
    <span>Glifos: <strong class="text-neutral-200">{editorStore.layout.placements.length}</strong></span>
    {#if editorStore.exportError}
      <span class="text-red-400">{editorStore.exportError}</span>
    {/if}
  </div>

  <div class="flex flex-wrap items-center gap-1.5">
    <button
      type="button"
      onclick={() => editorStore.exportSvg(false)}
      class="rounded-md border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-neutral-200 hover:border-neutral-500"
    >
      SVG limpio
    </button>
    <button
      type="button"
      onclick={() => editorStore.exportSvg(true)}
      class="rounded-md border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-neutral-200 hover:border-neutral-500"
    >
      SVG con filtro
    </button>
    <button
      type="button"
      disabled={editorStore.exporting}
      onclick={() => void editorStore.exportPng(2048)}
      class="rounded-md bg-violet-600 px-2.5 py-1.5 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
    >
      {editorStore.exporting ? 'Renderizando...' : 'PNG 2K'}
    </button>
    <button
      type="button"
      disabled={editorStore.exporting}
      onclick={() => void editorStore.exportPng(4096)}
      class="rounded-md bg-violet-700 px-2.5 py-1.5 font-medium text-white hover:bg-violet-600 disabled:opacity-50"
    >
      PNG 4K
    </button>
  </div>
</div>
