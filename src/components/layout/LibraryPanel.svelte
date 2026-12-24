<script lang="ts">
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import SvgDropzone from '../library/SvgDropzone.svelte';
  import GlyphGrid from '../library/GlyphGrid.svelte';
  import GlyphMetaEditor from '../library/GlyphMetaEditor.svelte';
  import RuleList from '../library/RuleList.svelte';
  import PackButtons from '../library/PackButtons.svelte';

  let tab = $state<'glyphs' | 'rules'>('glyphs');
</script>

<aside class="flex h-full w-72 shrink-0 flex-col border-r border-neutral-800 bg-neutral-950/90 lg:w-80">
  <div class="grid grid-cols-2 border-b border-neutral-800 text-xs font-medium">
    <button
      type="button"
      onclick={() => (tab = 'glyphs')}
      class="py-2.5 transition {tab === 'glyphs'
        ? 'border-b-2 border-violet-500 text-violet-200'
        : 'text-neutral-400 hover:text-neutral-200'}"
    >
      Glifos ({libraryStore.glyphs.length})
    </button>
    <button
      type="button"
      onclick={() => (tab = 'rules')}
      class="py-2.5 transition {tab === 'rules'
        ? 'border-b-2 border-violet-500 text-violet-200'
        : 'text-neutral-400 hover:text-neutral-200'}"
    >
      Reglas ({libraryStore.rules.length})
    </button>
  </div>

  <div class="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
    {#if tab === 'glyphs'}
      <SvgDropzone />
      <GlyphMetaEditor />
      <GlyphGrid />
    {:else}
      <RuleList />
    {/if}
  </div>

  <div class="p-3 pt-0">
    <PackButtons />
  </div>
</aside>
