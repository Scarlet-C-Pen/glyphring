<script lang="ts">
  import { onMount } from 'svelte';
  import { libraryStore } from './stores/libraryStore.svelte';
  import AppShell from './components/layout/AppShell.svelte';

  onMount(() => {
    void libraryStore.init();
  });
</script>

<AppShell />
