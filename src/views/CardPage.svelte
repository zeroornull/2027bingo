<script lang="ts">
  import BingoGrid from "../components/BingoGrid.svelte";
  import PredictDialog from "../components/PredictDialog.svelte";
  import ShareBar from "../components/ShareBar.svelte";
  import { useHref } from "../locale";
  import type { Cell } from "../lib/bingo-core";
  import type { PublicCard, PubUi } from "../types";

  let {
    slug,
    card,
    cells,
    ui,
  }: {
    slug: string;
    card: PublicCard;
    cells: Cell[];
    ui: PubUi;
  } = $props();
  const href = useHref();
  const who = $derived(card.nickname === "you" ? "the" : "their");
  const from = $derived(`/create?from=${encodeURIComponent(slug)}`);
</script>

<section class="bingo-frame sheet">
  <p class="bingo-kicker"><span>◆</span> The future is unwritten <span>◆</span></p>
  <h1 class="bingo-display lift card-title">{card.title || `${card.nickname}'s 2027 Bingo`}</h1>
  <p class="lede">What do you think will happen to {card.nickname} in 2027?</p>
  <p class="lede tight">Add your prediction to {who} bingo card!</p>
  <div class="grid-wrap"><BingoGrid {cells} interactive /></div>
  <p class="count">{card.filled} out of 24 predictions filled.{card.empty ? ` ${card.empty} squares still open.` : " Card is full."}</p>
  <button class="bingo-cta gap" type="button" data-action="predict">Make a prediction for {card.nickname}</button>
  <div class="gap"><ShareBar {slug} nickname={card.nickname} /></div>
  {#if ui.poster}
    <div class="mt3">
      <div class="pair">
        <button class="pill" type="button" data-poster="story">Story 1080×1920</button>
        <button class="pill" type="button" data-poster="post">Post 1080×1080</button>
      </div>
    </div>
  {/if}
  {#if ui.thanks}
    <div class="thanks">
      <p class="ttl">Your prediction is in! ✨</p>
      <p class="mt1">Now let your friends predict YOUR 2027.</p>
      <a class="bingo-cta short mt3" href={href(from)}>Create My Own Bingo Card</a>
    </div>
  {:else}
    <p class="center mt4"><a class="bingo-ghost" href={href(from)}>Create your own 2027 Bingo ↗</a></p>
  {/if}
  <p class="fine">Public cards can be forwarded. Do not add private details.</p>
  <button class="tiny" type="button" data-action="report-toggle">Report abuse</button>
  {#if ui.report}
    <form class="report" data-report="1">
      <textarea class="field" data-field="reason" placeholder="What’s wrong?" value={ui.reason}></textarea>
      <button class="pill" type="submit">Send report</button>
    </form>
  {/if}
</section>
{#if ui.open}
  <PredictDialog
    title={`Predict ${card.nickname}'s 2027`}
    hint={`What do you think will happen to ${card.nickname} in 2027?`}
    owner={false}
    content={ui.content}
    name={ui.name}
    ideas={ui.ideas}
    err={ui.err}
    busy={false}
    label="Submit prediction"
  />
{/if}
