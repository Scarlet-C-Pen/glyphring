<script lang="ts">
  import type { ImportMode } from '../../core/storage';
  import { libraryStore } from '../../stores/libraryStore.svelte';

  let mode = $state<ImportMode>('merge');
  let fileInput: HTMLInputElement | null = null;
  let error = $state('');

  async function onImportFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    error = '';
    try {
      const text = await file.text();
      libraryStore.importPackText(text, mode);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Error al leer el paquete.';
    } finally {
      input.value = '';
    }
  }
</script>

<div class="flex flex-col gap-2 border-t border-neutral-800 pt-2.5 text-xs">
  <button
    type="button"
    onclick={() => void libraryStore.loadDemoPack()}
    class="w-full rounded-md border border-violet-500/40 bg-violet-500/15 px-2.5 py-1.5 font-medium text-violet-200 hover:bg-violet-500/25"
  >
    ✦ Cargar demo-pack.json (12 glifos)
  </button>

  <div class="grid grid-cols-2 gap-1.5">
    <button
      type="button"
      onclick={() => libraryStore.exportPack()}
      class="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-neutral-200 hover:border-neutral-500"
    >
      Exportar .json
    </button>
    <button
      type="button"
      onclick={() => fileInput?.click()}
      class="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-neutral-200 hover:border-neutral-500"
    >
      Importar .json
    </button>
  </div>

  <div class="flex items-center justify-between text-[11px] text-neutral-400">
    <label class="flex items-center gap-1.5">
      <span>Al importar:</span>
      <select bind:value={mode} class="rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 text-neutral-200">
        <option value="merge">Fusionar</option>
        <option value="replace">Reemplazar</option>
      </select>
    </label>
    <button type="button" onclick={() => libraryStore.clearAll()} class="text-red-400 hover:underline">
      Vaciar
    </button>
  </div>

  {#if error}
    <p class="text-[11px] text-red-400">{error}</p>
  {:else if libraryStore.status}
    <p class="text-[11px] text-neutral-400">{libraryStore.status}</p>
  {/if}

  <input bind:this={fileInput} type="file" accept=".json,application/json" class="hidden" onchange={onImportFile} />
</div>
