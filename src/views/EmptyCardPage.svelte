<script lang="ts">
  import MissFrame from "../components/MissFrame.svelte";
  import { useHref } from "../locale";

  const href = useHref();
</script>

<MissFrame articleClass="gen-wrap">
  <h1>2027 bingo card</h1>
  <p class="miss-lead">This page opens from a public share link.</p>
  <div class="gen-frame card-frame">
    <div class="share-row">
      <input class="gen-input" readonly value="" />
      <button class="miss-btn" type="button">Copy link</button>
    </div>
    <button class="miss-btn gen-wide" type="button">Share</button>
    <div hidden>
      <label class="gen-label" for="pred">Your prediction</label>
      <textarea class="gen-input gen-area" id="pred" maxlength={80} placeholder="They finally visit Japan"></textarea>
      <label class="gen-label" for="from">Your name (optional)</label>
      <input class="gen-input" id="from" type="text" maxlength={24} />
      <p class="err">Open a card from a share link, or create one.</p>
      <button class="miss-btn gen-wide" type="button">Send prediction</button>
    </div>
    <label class="gen-label" for="why">Report this card</label>
    <input class="gen-input" id="why" type="text" />
    <button class="miss-btn" type="button">Send report</button>
  </div>
  <div class="gen-prose">
    <p>Open this page from a public share link (<code>/b?r=</code> plus the card id). Tap a dashed square, write a short prediction, and send it. The owner decides what lands on the public 5×5. This page is not listed in search results because every card is personal. To start your own grid, <a href={href("/create")}>create a 2027 bingo card</a>.</p>
  </div>
</MissFrame>
