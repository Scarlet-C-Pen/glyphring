<script lang="ts">
  import { libraryStore } from '../../stores/libraryStore.svelte';

  let dragging = $state(false);
  let inputEl: HTMLInputElement | null = null;

  function onDrop(e: DragEvent) {
    e.preventDefault();
    dragging = false;
    if (e.dataTransfer?.files?.length) {
      void libraryStore.addSvgFiles(e.dataTransfer.files);
    }
  }

  function onChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    if (input.files?.length) {
      void libraryStore.addSvgFiles(input.files);
      input.value = '';
    }
  }
</script>

<div
  role="button"
  tabindex="0"
  ondragover={(e) => { e.preventDefault(); dragging = true; }}
  ondragleave={() => (dragging = false)}
  ondrop={onDrop}
  onclick={() => inputEl?.click()}
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputEl?.click(); }}
  class="cursor-pointer rounded-lg border border-dashed p-3 text-center text-xs transition {dragging
    ? 'border-violet-400 bg-violet-500/10 text-violet-200'
    : 'border-neutral-700 bg-neutral-900/60 text-neutral-400 hover:border-neutral-500 hover:text-neutral-200'}"
>
  <p class="font-medium text-neutral-200">Importar glifos .SVG</p>
  <p class="mt-0.5 text-[11px] text-neutral-400">Arrastra archivos aquí o haz clic (selección múltiple)</p>
  <input
    bind:this={inputEl}
    type="file"
    accept=".svg,image/svg+xml"
    multiple
    class="hidden"
    onchange={onChange}
  />
</div>
