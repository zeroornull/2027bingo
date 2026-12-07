<script lang="ts">
  import BingoGrid from "../components/BingoGrid.svelte";
  import PredictDialog from "../components/PredictDialog.svelte";
  import ShareBar from "../components/ShareBar.svelte";
  import ThemePicker from "../components/ThemePicker.svelte";
  import type { Cell } from "../lib/bingo-core";
  import type { ManageCard, ManUi } from "../types";

  let {
    gate = false,
    slug = "",
    card = null,
    cells = [],
    ui,
  }: {
    gate?: boolean;
    slug?: string;
    card?: ManageCard | null;
    cells?: Cell[];
    ui: ManUi;
  } = $props();

  const waiting = $derived(card?.incoming || []);
</script>

{#if gate}
  <section class="bingo-frame sheet" style="max-width: 28rem">
    <h1 class="bingo-display gate-title">Restore manage access</h1>
    <p class="hint-left">Paste the private key from your access link. It never goes into the page URL after restore.</p>
    <input class="field mt4" data-field="key" placeholder="Private key" value={ui.key} />
    {#if ui.err}<p class="err">{ui.err}</p>{/if}
    <button class="bingo-cta gap" type="button" data-action="unlock">Unlock card</button>
  </section>
{:else if card}
  <section class="bingo-frame sheet">
    <p class="bingo-kicker">Your private dashboard</p>
    <h1 class="bingo-display lift">{card.title}</h1>
    <p class="lede">{card.filled} / 24 filled · {waiting.length} waiting</p>
    <div class="grid-wrap"><BingoGrid {cells} interactive /></div>
    <div class="mt5"><ShareBar {slug} nickname={card.nickname} /></div>
    <div class="mt3">
      <div class="pair">
        <button class="pill" type="button" data-poster="story">Story 1080×1920</button>
        <button class="pill" type="button" data-poster="post">Post 1080×1080</button>
      </div>
    </div>
    <div class="note">
      <p class="ttl">Save your private access link</p>
      <p>{card.recoveryHint}</p>
      <button class="linkish" type="button" data-action="copy-private">Copy private link</button>
    </div>
  </section>
  <h2 class="bingo-display subhead">Incoming predictions</h2>
  <div class="block stack">
    {#if waiting.length}
      {#each waiting as item (item.id)}
        <article class="bingo-frame incoming">
          <p class="ttl">{item.content}</p>
          <p class="who">{item.contributorName || "Anonymous"}</p>
          <div class="row">
            <button class="mini go" type="button" data-mod="approve" data-id={item.id}>Approve</button>
            <button class="mini stop" type="button" data-mod="reject" data-id={item.id}>Reject</button>
          </div>
        </article>
      {/each}
    {:else}
      <p class="hint-left">Nothing waiting. Share the public link.</p>
    {/if}
  </div>
  <h2 class="bingo-display subhead">Edit card</h2>
  <section class="block edit-card">
    <label class="lbl next">Nickname</label>
    <input class="field" data-field="nick" value={ui.nick} />
    <div class="mt3"><ThemePicker value={card.theme} /></div>
    <button class="pill mt3" type="button" data-action="save-card">Save changes</button>
    <p class="hint-left mt4">{card.completionOpen ? "Tap a filled square to mark it completed for 2027." : "Marking predictions complete opens on January 1, 2027."}</p>
    {#if ui.err}<p class="err">{ui.err}</p>{/if}
    <button class="danger" type="button" data-action="delete-card">Delete card</button>
  </section>
  {#if ui.open}
    <PredictDialog
      title="Fill this square"
      hint="Write what you think belongs on your card."
      owner
      content={ui.content}
      name=""
      ideas={ui.ideas}
      err=""
      busy={ui.busy}
      label="Save to card"
    />
  {/if}
{/if}
