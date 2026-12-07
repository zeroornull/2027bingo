<script lang="ts">
  import { THEME_META, THEMES } from "../lib/bingo-core";

  let { value }: { value: string } = $props();
</script>

<div class="gen-themes">
  {#each THEMES as id (id)}
    <label data-theme={id}><input type="radio" name="theme" value={id} checked={id === value} /> {THEME_META[id].name}</label>
  {/each}
</div>
