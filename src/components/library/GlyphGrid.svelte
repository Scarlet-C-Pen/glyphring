<script lang="ts">
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import { editorStore } from '../../stores/editorStore.svelte';

  let query = $state('');

  const filtered = $derived(
    query.trim()
      ? libraryStore.glyphs.filter((g) => {
          const q = query.trim().toLowerCase();
          return (
            g.token.toLowerCase().includes(q) ||
            g.name.toLowerCase().includes(q) ||
            (g.category?.toLowerCase().includes(q) ?? false)
          );
        })
      : libraryStore.glyphs,
  );

  const catColor = (id?: string) =>
    libraryStore.categories.find((c) => c.id === id)?.color ?? '#71717a';
</script>

<div class="flex flex-col gap-2">
  <input
    type="search"
    bind:value={query}
    placeholder="Filtrar por token, nombre o categoría..."
    class="w-full rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder-neutral-500 focus:border-violet-500 focus:outline-none"
  />

  {#if filtered.length === 0}
    <p class="py-6 text-center text-xs text-neutral-500">
      No hay glifos. Importa archivos .svg arriba o carga el paquete de ejemplo.
    </p>
  {:else}
    <p class="text-[11px] text-neutral-500">Clic: insertar · Shift+clic: unir con guion (-)</p>
    <div class="grid grid-cols-3 gap-2">
      {#each filtered as glyph (glyph.id)}
        <div
          class="group relative flex flex-col items-center rounded-lg border p-2 transition {libraryStore.selectedGlyphId === glyph.id
            ? 'border-violet-500 bg-violet-500/10'
            : 'border-neutral-800 bg-neutral-900/70 hover:border-neutral-600'}"
        >
          <button
            type="button"
            title="Insertar {glyph.token} en el cántico"
            onclick={(e) => editorStore.appendToken(glyph.token, e.shiftKey)}
            class="flex w-full flex-col items-center gap-1 focus:outline-none"
          >
            <svg
              viewBox="0 0 100 100"
              class="h-11 w-11 text-neutral-200 transition group-hover:text-violet-300"
              stroke-width="3"
            >
              {@html glyph.body}
            </svg>
            <span class="max-w-full truncate font-mono text-xs font-medium text-neutral-100">
              {glyph.token}
            </span>
          </button>

          {#if glyph.category}
            <span
              class="mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium"
              style="background-color: {catColor(glyph.category)}22; color: {catColor(glyph.category)}"
            >
              {glyph.category}
            </span>
          {/if}

          <button
            type="button"
            title="Editar metadatos"
            onclick={() => (libraryStore.selectedGlyphId = libraryStore.selectedGlyphId === glyph.id ? null : glyph.id)}
            class="absolute top-1 right-1 rounded px-1 text-[10px] text-neutral-500 opacity-70 hover:bg-neutral-800 hover:text-neutral-200 group-hover:opacity-100"
          >
            ✎
          </button>
        </div>
      {/each}
    </div>
  {/if}
</div>
