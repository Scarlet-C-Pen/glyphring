<script lang="ts">
  import type { GlyphKind } from '../../core/types/glyph';
  import { libraryStore } from '../../stores/libraryStore.svelte';

  let newCat = $state('');
  const glyph = $derived(libraryStore.selectedGlyph);

  function addCat() {
    if (!newCat.trim()) return;
    libraryStore.addCategory(newCat);
    if (glyph) {
      const id = newCat.trim().toLowerCase().replace(/\s+/g, '-');
      libraryStore.updateGlyph(glyph.id, { category: id });
    }
    newCat = '';
  }
</script>

{#if glyph}
  <div class="rounded-lg border border-violet-500/40 bg-neutral-900/90 p-3 text-xs">
    <div class="mb-2 flex items-center justify-between">
      <span class="font-semibold text-violet-300">Editar glifo</span>
      <button
        type="button"
        onclick={() => (libraryStore.selectedGlyphId = null)}
        class="text-neutral-400 hover:text-neutral-100"
      >
        ✕
      </button>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <label class="flex flex-col gap-1">
        <span class="text-[11px] text-neutral-400">Token</span>
        <input
          type="text"
          value={glyph.token}
          oninput={(e) => libraryStore.updateGlyph(glyph.id, { token: e.currentTarget.value.replace(/\s+/g, '') })}
          class="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 font-mono text-neutral-100"
        />
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-[11px] text-neutral-400">Nombre</span>
        <input
          type="text"
          value={glyph.name}
          oninput={(e) => libraryStore.updateGlyph(glyph.id, { name: e.currentTarget.value })}
          class="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
        />
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-[11px] text-neutral-400">Categoría</span>
        <select
          value={glyph.category ?? ''}
          onchange={(e) => {
            const val = e.currentTarget.value;
            libraryStore.updateGlyph(glyph.id, val ? { category: val } : { category: undefined });
          }}
          class="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
        >
          <option value="">Sin categoría</option>
          {#each libraryStore.categories as cat (cat.id)}
            <option value={cat.id}>{cat.label}</option>
          {/each}
        </select>
      </label>

      <label class="flex flex-col gap-1">
        <span class="text-[11px] text-neutral-400">Tipo SVG</span>
        <select
          value={glyph.kind}
          onchange={(e) => libraryStore.updateGlyph(glyph.id, { kind: e.currentTarget.value as GlyphKind })}
          class="rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
        >
          <option value="stroke">Trazo (stroke)</option>
          <option value="fill">Relleno (fill)</option>
        </select>
      </label>
    </div>

    <div class="mt-2 flex gap-1.5">
      <input
        type="text"
        bind:value={newCat}
        placeholder="Nueva categoría..."
        class="flex-1 rounded border border-neutral-800 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-200"
      />
      <button
        type="button"
        onclick={addCat}
        class="rounded bg-neutral-800 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-700"
      >
        + Crear
      </button>
    </div>

    <div class="mt-3 flex justify-end">
      <button
        type="button"
        onclick={() => libraryStore.removeGlyph(glyph.id)}
        class="rounded border border-red-900/70 bg-red-950/40 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-900/50"
      >
        Eliminar glifo
      </button>
    </div>
  </div>
{/if}
