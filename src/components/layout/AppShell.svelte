<script lang="ts">
  import LibraryPanel from './LibraryPanel.svelte';
  import CanvasPanel from './CanvasPanel.svelte';
  import InspectorPanel from './InspectorPanel.svelte';
</script>

<div class="flex h-screen flex-col overflow-hidden bg-neutral-950 text-neutral-100">
  <header class="flex h-11 shrink-0 items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4">
    <div class="flex items-center gap-2.5">
      <span class="inline-block h-2.5 w-2.5 rounded-full bg-violet-500"></span>
      <h1 class="text-sm font-semibold tracking-wide text-neutral-100">GlyphRing</h1>
      <span class="hidden text-xs text-neutral-500 sm:inline">
        Generador modular de círculos de hechicería · 100 % offline
      </span>
    </div>
    <span class="rounded border border-neutral-800 bg-neutral-900 px-2 py-0.5 text-[11px] text-neutral-400">
      Local-first · IndexedDB
    </span>
  </header>

  <div class="flex min-h-0 flex-1">
    <LibraryPanel />
    <CanvasPanel />
    <InspectorPanel />
  </div>
</div>
