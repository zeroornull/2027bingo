<script lang="ts">
  import MissFrame from "../components/MissFrame.svelte";
</script>

<MissFrame articleClass="gen-wrap">
  <h1>Manage your card</h1>
  <p class="miss-lead">Private page. Do not send this URL to the group chat.</p>
  <div class="gen-frame manage-frame">
    <p class="gen-muted">Private manage page. Do not send this URL — it is the key to the card. Share the public link instead.</p>
    <div class="share-row">
      <input class="gen-input" readonly value="" />
      <button class="miss-btn" type="button">Copy public link</button>
    </div>
    <h2 class="idea-cat">Incoming predictions</h2>
    <label class="gen-label" for="own">Write a square yourself</label>
    <textarea class="gen-input gen-area" id="own" maxlength={80}></textarea>
    <label class="gen-label" for="slot">Empty square number (1–25, skip the center)</label>
    <input class="gen-input" id="slot" inputmode="numeric" placeholder="3" />
    <button class="miss-btn" type="button">Place on card</button>
    <p class="err">Missing card id.</p>
    <button class="miss-btn" type="button">Delete this card</button>
  </div>
  <div class="gen-prose">
    <p>This is the private manage page for a 2027 bingo card. Bookmark the full URL before you close the tab. Send friends the public link, not this one. You can approve incoming predictions, write squares yourself, mark squares complete after 1 January 2027, and delete the card. Lost manage links cannot be reset.</p>
  </div>
</MissFrame>
