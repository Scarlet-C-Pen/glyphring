<script lang="ts">
  import { FILTERS } from '../../core/filters';
  import type { BorderStyle } from '../../core/svg';
  import { editorStore } from '../../stores/editorStore.svelte';

  const st = $derived(editorStore.style);
  const active = $derived(editorStore.activeFilter);
  const fParams = $derived(editorStore.activeFilterParams);
</script>

<section class="flex flex-col gap-3 border-t border-neutral-800 pt-3 text-xs">
  <h3 class="font-semibold tracking-wide text-neutral-200 uppercase">Estética y Trazo</h3>

  <div class="grid grid-cols-2 gap-1.5">
    {#each FILTERS as fl (fl.id)}
      <button
        type="button"
        title={fl.description}
        onclick={() => editorStore.setFilter(fl.id)}
        class="rounded-md border px-2.5 py-1.5 text-left transition {editorStore.filterId === fl.id
          ? 'border-violet-500 bg-violet-500/20 text-violet-100'
          : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-600'}"
      >
        <div class="font-medium">{fl.label}</div>
      </button>
    {/each}
  </div>

  <div class="grid grid-cols-2 gap-2">
    <label class="flex items-center justify-between rounded border border-neutral-800 bg-neutral-900 px-2 py-1 text-[11px]">
      <span class="text-neutral-400">Color</span>
      <input
        type="color"
        value={st.color}
        oninput={(e) => editorStore.patchStyle({ color: e.currentTarget.value })}
        class="h-5 w-7 cursor-pointer bg-transparent"
      />
    </label>

    <label class="flex items-center justify-between gap-1 rounded border border-neutral-800 bg-neutral-900 px-2 py-1 text-[11px]">
      <span class="text-neutral-400">Aro</span>
      <select
        value={st.borderStyle}
        onchange={(e) => editorStore.patchStyle({ borderStyle: e.currentTarget.value as BorderStyle })}
        class="bg-transparent text-neutral-100 focus:outline-none"
      >
        <option value="double" class="bg-neutral-900">Doble</option>
        <option value="single" class="bg-neutral-900">Simple</option>
        <option value="ornate" class="bg-neutral-900">Ornado</option>
        <option value="none" class="bg-neutral-900">Sin aro</option>
      </select>
    </label>
  </div>

  <label class="flex flex-col gap-1">
    <div class="flex justify-between text-[11px]">
      <span class="text-neutral-400">Grosor de trazo (stroke)</span>
      <span class="font-mono text-neutral-200">{st.strokeWidth}px</span>
    </div>
    <input
      type="range" min="0.5" max="8" step="0.25" value={st.strokeWidth}
      oninput={(e) => editorStore.patchStyle({ strokeWidth: Number(e.currentTarget.value) })}
      class="accent-violet-500"
    />
  </label>

  <label class="flex flex-col gap-1">
    <div class="flex justify-between text-[11px]">
      <span class="text-neutral-400">Ajuste de relleno (fill)</span>
      <span class="font-mono text-neutral-200">{st.fillWeight > 0 ? `+${st.fillWeight}` : st.fillWeight}</span>
    </div>
    <input
      type="range" min="-2" max="2" step="0.25" value={st.fillWeight}
      oninput={(e) => editorStore.patchStyle({ fillWeight: Number(e.currentTarget.value) })}
      class="accent-violet-500"
    />
  </label>

  {#if active.params.length > 0}
    <div class="flex flex-col gap-2 rounded-lg border border-neutral-800 bg-neutral-900/60 p-2.5">
      <div class="flex items-center justify-between">
        <span class="text-[11px] font-medium text-violet-300">Ajustes de {active.label}</span>
        {#if active.id === 'chalk' || active.id === 'blood'}
          <button
            type="button"
            onclick={() => editorStore.rerollSeed()}
            class="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-300 hover:bg-neutral-700"
          >
            ↻ Semilla #{editorStore.seed}
          </button>
        {/if}
      </div>

      {#each active.params as spec (spec.key)}
        {#if spec.type === 'range'}
          <label class="flex flex-col gap-0.5">
            <div class="flex justify-between text-[11px]">
              <span class="text-neutral-400">{spec.label}</span>
              <span class="font-mono text-neutral-200">{fParams[spec.key] ?? spec.defaultValue}</span>
            </div>
            <input
              type="range" min={spec.min} max={spec.max} step={spec.step}
              value={Number(fParams[spec.key] ?? spec.defaultValue)}
              oninput={(e) => editorStore.setFilterParam(spec.key, Number(e.currentTarget.value))}
              class="accent-violet-500"
            />
          </label>
        {:else if spec.type === 'color'}
          <label class="flex items-center justify-between text-[11px]">
            <span class="text-neutral-400">{spec.label}</span>
            <input
              type="color"
              value={String(fParams[spec.key] ?? spec.defaultValue)}
              oninput={(e) => editorStore.setFilterParam(spec.key, e.currentTarget.value)}
              class="h-5 w-8 cursor-pointer bg-transparent"
            />
          </label>
        {/if}
      {/each}
    </div>
  {/if}
</section>
