<script lang="ts">
  import type { Snippet } from "svelte";
  import { useHref } from "../locale";

  let { articleClass, bare = false, children }: { articleClass: string; bare?: boolean; children: Snippet } = $props();
  const href = useHref();
</script>

{#if bare}
  <div class="miss">
    <header class="miss-bar">
      <div class="miss-row">
        <a class="miss-brand" href={href("/")}><img src="/missing-icon.svg" width={32} height={32} alt="" />{"2027 Bingo"}</a>
        <nav class="miss-nav">
          <a href={href("/create")}>Create a card</a>
          <a href={href("/ideas")}>Bingo card ideas</a>
          <a href={href("/how-to-play")}>How to play</a>
        </nav>
      </div>
    </header>
    <article class={articleClass}>{@render children()}</article>
  </div>
{:else}
  <div class="miss">
    <a class="skip" href="#main">Skip to content</a>
    <header class="miss-bar">
      <div class="miss-row">
        <a class="miss-brand" href={href("/")}><img src="/missing-icon.svg" width={32} height={32} alt="" />{"2027 Bingo"}</a>
        <nav class="miss-nav">
          <a href={href("/create")}>Create a card</a>
          <a href={href("/ideas")}>Bingo card ideas</a>
          <a href={href("/how-to-play")}>How to play</a>
        </nav>
      </div>
    </header>
    <article id="main" class={articleClass}>{@render children()}</article>
    <footer class="site-footer">
      <div class="row">
        <p>Free 2027 bingo cards for friends. No account.</p>
        <nav aria-label="Legal">
          <a href={href("/about")}>About</a>
          <a href={href("/privacy")}>Privacy</a>
          <a href={href("/terms")}>Terms</a>
          <a href={href("/templates")}>Templates</a>
        </nav>
      </div>
    </footer>
  </div>
{/if}
