<script lang="ts">
  import type { Snippet } from "svelte";
  import { useHref } from "../locale";

  const LINKS: [string, string][] = [
    ["/create", "Create"],
    ["/ideas", "Ideas"],
    ["/generator", "Generator"],
    ["/how-to-play", "How to play"],
  ];

  const FOOT: [string, string][] = [
    ["/ideas", "Ideas"],
    ["/templates", "Templates"],
    ["/predictions", "Predictions"],
    ["/about", "About"],
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
  ];

  let { theme, toast, children }: { theme: string; toast: string; children: Snippet } = $props();
  const href = useHref();
</script>

<div class="bingo-app" data-bingo-theme={theme}>
  <header class="shell topbar">
    <a class="bingo-display brand" href={href("/")}>2027 Bingo</a>
    <nav class="nav">
      {#each LINKS as [path, label] (path)}
        <a class="bingo-ghost" href={href(path)}>{label}</a>
      {/each}
    </nav>
    <a class="make" href={href("/create")}>Make yours</a>
  </header>
  <main class="shell page">{@render children()}</main>
  <footer class="shell foot">
    <nav>
      {#each FOOT as [path, label] (path)}
        <a class="bingo-ghost" href={href(path)}>{label}</a>
      {/each}
    </nav>
    <p>Free to use. No sign-up. Built for friends, not ads.</p>
  </footer>
  {#if toast}<div class="toast">{toast}</div>{/if}
</div>
