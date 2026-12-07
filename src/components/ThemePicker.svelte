<script lang="ts">
  import { THEME_META, THEMES } from "../lib/bingo-core";

  let { value }: { value: string } = $props();
</script>

<div class="theme-grid">
  {#each THEMES as id (id)}
    {@const meta = THEME_META[id]}
    <button type="button" class={id === value ? "theme-opt on" : "theme-opt"} data-theme={id}>
      <b>{meta.name}</b>
      <span>{meta.blurb}</span>
    </button>
  {/each}
</div>
