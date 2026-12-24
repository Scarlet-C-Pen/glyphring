<script lang="ts">
  import ChantInput from '../editor/ChantInput.svelte';
  import LayoutSliders from '../editor/LayoutSliders.svelte';
  import StylePicker from '../editor/StylePicker.svelte';
</script>

<aside class="flex h-full w-72 shrink-0 flex-col gap-4 overflow-y-auto border-l border-neutral-800 bg-neutral-950/90 p-3.5 lg:w-80">
  <ChantInput />
  <StylePicker />
  <LayoutSliders />
</aside>
