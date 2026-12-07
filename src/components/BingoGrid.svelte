<script lang="ts">
  import type { Cell } from "../lib/bingo-core";

  let { cells, interactive = false, who = "" }: { cells: Cell[]; interactive?: boolean; who?: string } = $props();

  function glyphChar(name: string) {
    if (name === "star") return "★";
    if (name === "heart") return "♡";
    if (name === "sun") return "☀";
    if (name === "diamond") return "✦";
    return name || "";
  }
</script>

<div class="bingo-grid">
  {#each cells as cell (cell.position)}
    {@const clickable = interactive && !cell.isFree}
    {@const cls = [
      "bingo-cell",
      `bingo-cell-${cell.tone}`,
      cell.isCompleted && !cell.isFree ? "bingo-cell-done" : "",
      cell.line ? "bingo-cell-line" : "",
      clickable ? "cursor-pointer" : "cursor-default",
    ].filter(Boolean).join(" ")}
    {@const labelCls = cell.isFree ? "cell-label caps" : "cell-label"}
    <button
      type="button"
      class={cls}
      disabled={!interactive || cell.isFree}
      data-cell={cell.position}
      title={cell.content || "Add a prediction"}
    >
      {#if !cell.content}
        <span class="plus">+</span>
      {:else if who}
        <span class={labelCls}>{cell.content}</span>
        {#if !cell.isFree}<span class="who">{who}</span>{/if}
      {:else}
        <span class={labelCls}>{cell.content}</span>
        <span class={cell.isFree ? "glyph free-glyph" : "glyph"}>{glyphChar(cell.isFree ? "star" : cell.glyph)}</span>
      {/if}
    </button>
  {/each}
</div>
