<script lang="ts">
  import MissFrame from "../components/MissFrame.svelte";
  import { useHref } from "../locale";

  const href = useHref();
  document.title = "This 2027 bingo page is not here";
</script>

<MissFrame bare articleClass="miss-wrap">
  <p class="miss-kicker">Missing page</p>
  <h1>This 2027 bingo page is not here</h1>
  <p class="miss-lead">The link may be old, mistyped, or it pointed at a card from before this rebuild. New cards start empty — previous visitor cards were not copied over.</p>
  <p class="miss-action">
    <a class="miss-btn" href={href("/create")}>Create a 2027 bingo card</a>
  </p>
  <p class="miss-related">
    <a href={href("/")}>2027 bingo card maker</a>
    <a href={href("/ideas")}>Bingo card ideas</a>
    <a href={href("/how-to-play")}>How to play</a>
  </p>
</MissFrame>
