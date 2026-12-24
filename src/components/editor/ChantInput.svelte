<script lang="ts">
  import { editorStore } from '../../stores/editorStore.svelte';

  const unknownCount = $derived(
    editorStore.ast.diagnostics.filter((d) => d.code === 'unknown-token').length,
  );
</script>

<section class="flex flex-col gap-2">
  <div class="flex items-center justify-between">
    <label for="chant-input" class="text-xs font-semibold tracking-wide text-neutral-200 uppercase">
      Cántico
    </label>
    <span class="text-[11px] text-neutral-400">
      {editorStore.ast.nodes.length} nodos · {editorStore.layout.rings.length} anillo(s)
    </span>
  </div>

  <textarea
    id="chant-input"
    rows="3"
    bind:value={editorStore.chant}
    placeholder="Escribe tokens separados por espacios y compuestos con guion (-)"
    class="w-full resize-y rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 font-mono text-xs text-neutral-100 placeholder-neutral-500 focus:border-violet-500 focus:outline-none"
  ></textarea>

  {#if editorStore.ast.nodes.length > 0}
    <div class="flex flex-wrap gap-1">
      {#each editorStore.ast.nodes as node, ni (ni)}
        <span class="inline-flex items-center rounded border border-neutral-800 bg-neutral-900/80 px-1.5 py-0.5 font-mono text-[11px]">
          {#each node.parts as part, pi (pi)}
            {#if pi > 0}<span class="text-neutral-600">-</span>{/if}
            <span class={part.glyphId === null ? 'text-amber-400 underline decoration-dotted' : 'text-neutral-200'}>
              {part.token}
            </span>
          {/each}
        </span>
      {/each}
    </div>
  {/if}

  {#if editorStore.ast.diagnostics.length > 0}
    <div class="rounded-md border border-amber-500/30 bg-amber-950/25 px-2.5 py-1.5 text-[11px] text-amber-300">
      {#if unknownCount > 0}
        <p class="font-medium">{unknownCount} token(s) desconocido(s) — mostrados como «?» en el sello:</p>
      {/if}
      <ul class="mt-0.5 space-y-0.5 text-amber-200/85">
        {#each editorStore.ast.diagnostics.slice(0, 4) as diag, idx (idx)}
          <li>• {diag.message}</li>
        {/each}
        {#if editorStore.ast.diagnostics.length > 4}
          <li class="text-amber-400/80">…y {editorStore.ast.diagnostics.length - 4} aviso(s) más.</li>
        {/if}
      </ul>
    </div>
  {/if}
</section>
