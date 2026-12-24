<script lang="ts">
  import { editorStore } from '../../stores/editorStore.svelte';

  let zoom = $state(1);
  let panX = $state(0);
  let panY = $state(0);
  let dragging = $state(false);
  let lastX = 0;
  let lastY = 0;

  const clampZoom = (z: number) => Math.min(4, Math.max(0.25, Number(z.toFixed(2))));

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoom = clampZoom(zoom * factor);
  }

  function onPointerDown(e: PointerEvent) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    panX += e.clientX - lastX;
    panY += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
  }

  function onPointerUp() {
    dragging = false;
  }

  function resetView() {
    zoom = 1;
    panX = 0;
    panY = 0;
  }
</script>

<div class="relative flex flex-1 flex-col overflow-hidden bg-neutral-950">
  <div
    role="application"
    aria-label="Lienzo interactivo del círculo de hechicería"
    onwheel={onWheel}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    class="relative flex flex-1 items-center justify-center overflow-hidden select-none {dragging
      ? 'cursor-grabbing'
      : 'cursor-grab'}"
    style="background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px); background-size: 20px 20px;"
  >
    <div
      class="h-[min(78vh,78vw)] w-[min(78vh,78vw)] max-h-[760px] max-w-[760px] transition-transform duration-75"
      style="transform: translate({panX}px, {panY}px) scale({zoom});"
    >
      {@html editorStore.svgString}
    </div>
  </div>

  <div class="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900/90 px-2 py-1 text-xs backdrop-blur">
    <button
      type="button"
      onclick={() => (zoom = clampZoom(zoom - 0.2))}
      class="rounded px-1.5 py-0.5 text-neutral-300 hover:bg-neutral-800"
    >
      −
    </button>
    <button
      type="button"
      onclick={resetView}
      class="min-w-12 rounded px-1.5 py-0.5 font-mono text-[11px] text-neutral-200 hover:bg-neutral-800"
    >
      {Math.round(zoom * 100)}%
    </button>
    <button
      type="button"
      onclick={() => (zoom = clampZoom(zoom + 0.2))}
      class="rounded px-1.5 py-0.5 text-neutral-300 hover:bg-neutral-800"
    >
      +
    </button>
  </div>
</div>
