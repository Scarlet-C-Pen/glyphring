<script lang="ts">
  import type { RuleTarget } from '../../core/types/rules';
  import { RING_MODIFIER_NAMES, NODE_MODIFIER_NAMES } from '../../core/svg';
  import { libraryStore } from '../../stores/libraryStore.svelte';

  let category = $state('negacion');
  let nextCategory = $state('');
  let target = $state<RuleTarget>('ring:outer');
  let modifier = $state('inverted-spikes');

  const modifiers = $derived(target.startsWith('ring:') ? RING_MODIFIER_NAMES : NODE_MODIFIER_NAMES);

  function onTargetChange(val: RuleTarget) {
    target = val;
    const list = val.startsWith('ring:') ? RING_MODIFIER_NAMES : NODE_MODIFIER_NAMES;
    if (!list.includes(modifier)) modifier = list[0] ?? '';
  }

  function createRule(e: SubmitEvent) {
    e.preventDefault();
    if (!category || !modifier) return;
    libraryStore.addRule({
      enabled: true,
      description: `${category}${nextCategory ? ` → ${nextCategory}` : ''} ⇒ ${modifier} (${target})`,
      when: { category, ...(nextCategory ? { next: { category: nextCategory } } : {}) },
      then: { target, modifier },
    });
  }
</script>

<div class="flex flex-col gap-3 text-xs">
  <form onsubmit={createRule} class="flex flex-col gap-2 rounded-lg border border-neutral-800 bg-neutral-900/70 p-2.5">
    <p class="font-semibold text-neutral-200">Nueva regla contextual</p>

    <div class="grid grid-cols-2 gap-1.5">
      <label class="flex flex-col gap-0.5">
        <span class="text-[10px] text-neutral-400">Si categoría es</span>
        <select bind:value={category} class="rounded border border-neutral-700 bg-neutral-950 px-1.5 py-1">
          {#each libraryStore.categories as c (c.id)}
            <option value={c.id}>{c.label}</option>
          {/each}
        </select>
      </label>

      <label class="flex flex-col gap-0.5">
        <span class="text-[10px] text-neutral-400">Y precede a (opc.)</span>
        <select bind:value={nextCategory} class="rounded border border-neutral-700 bg-neutral-950 px-1.5 py-1">
          <option value="">Cualquiera</option>
          {#each libraryStore.categories as c (c.id)}
            <option value={c.id}>{c.label}</option>
          {/each}
        </select>
      </label>

      <label class="flex flex-col gap-0.5">
        <span class="text-[10px] text-neutral-400">Aplicar sobre</span>
        <select
          value={target}
          onchange={(e) => onTargetChange(e.currentTarget.value as RuleTarget)}
          class="rounded border border-neutral-700 bg-neutral-950 px-1.5 py-1"
        >
          <option value="ring:outer">Anillo exterior</option>
          <option value="ring:current">Anillo actual</option>
          <option value="next">Nodo siguiente</option>
          <option value="self">Nodo actual</option>
          <option value="prev">Nodo anterior</option>
        </select>
      </label>

      <label class="flex flex-col gap-0.5">
        <span class="text-[10px] text-neutral-400">Modificador</span>
        <select bind:value={modifier} class="rounded border border-neutral-700 bg-neutral-950 px-1.5 py-1">
          {#each modifiers as m (m)}
            <option value={m}>{m}</option>
          {/each}
        </select>
      </label>
    </div>

    <button
      type="submit"
      class="rounded bg-violet-600 px-2.5 py-1.5 font-medium text-white hover:bg-violet-500"
    >
      + Añadir regla
    </button>
  </form>

  <div class="flex flex-col gap-1.5">
    {#each libraryStore.rules as rule (rule.id)}
      <div class="flex items-start justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900/50 p-2">
        <label class="flex cursor-pointer items-start gap-2">
          <input
            type="checkbox"
            checked={rule.enabled}
            onchange={(e) => libraryStore.updateRule(rule.id, { enabled: e.currentTarget.checked })}
            class="mt-0.5 accent-violet-500"
          />
          <div>
            <p class="font-medium text-neutral-200">
              {rule.when.category}{#if rule.when.next} → {rule.when.next.category}{/if}
            </p>
            <p class="text-[11px] text-violet-300">
              {rule.then.modifier} <span class="text-neutral-500">({rule.then.target})</span>
            </p>
          </div>
        </label>
        <button
          type="button"
          title="Eliminar regla"
          onclick={() => libraryStore.removeRule(rule.id)}
          class="text-neutral-500 hover:text-red-400"
        >
          ✕
        </button>
      </div>
    {/each}
  </div>
</div>
