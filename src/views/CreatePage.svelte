<script lang="ts">
  import { SAMPLE, shapeCells } from "../lib/bingo-core";
  import BingoGrid from "../components/BingoGrid.svelte";
  import MissFrame from "../components/MissFrame.svelte";
  import ThemeRadios from "../components/ThemeRadios.svelte";
  import { useHref } from "../locale";

  let { nickname, theme, error, busy }: { nickname: string; theme: string; error: string; busy: boolean } = $props();
  const href = useHref();
  const cells = $derived(shapeCells(
    SAMPLE.map((cell, index) => ({
      id: `p-${index}`,
      position: cell.position,
      content: cell.content,
      contributorName: nickname || "you",
      isCompleted: false,
    })),
  ));
</script>

<MissFrame articleClass="gen-wrap">
  <p class="miss-kicker">Create in seconds</p>
  <h1>Create My 2027 Bingo</h1>
  <p class="miss-lead">Pick a nickname and a theme. You get a public share link and a private manage link.</p>
  <div class="gen-frame">
    <label class="gen-label">Nickname</label>
    <input class="gen-input" data-field="nickname" maxlength={24} placeholder="Maya" value={nickname} />
    <p class="gen-label">Theme</p>
    <ThemeRadios value={theme} />
    <div class="gen-board"><BingoGrid {cells} who="friends" interactive={false} /></div>
    {#if error}<p class="err">{error}</p>{/if}
    <button class="miss-btn gen-wide" type="button" data-action="create" disabled={busy}>{busy ? "Creating…" : "Create My Card"}</button>
    <p class="gen-muted">You get a private manage link. Keep it. This site cannot reset a lost key.</p>
  </div>
  <div class="gen-prose">
    <h2>Create a 2027 bingo card in one minute</h2>
    <p>A 2027 bingo card maker should not feel like software. Type a nickname, pick a theme, tap create. You land on a private manage page with two URLs. One is public. One is yours. Send only the public one.</p>
    <p>The nickname is the label on the card, not a login. Friends see it at the top of the grid. You can use a first name, a group name, or a joke. Keep it short; it has to fit on a phone screenshot.</p>
    <p>The four themes are cosmetic. They do not change the rules. Cozy Vintage is the default because it photographs like a paper board. Y2K Pop is louder. Midnight Stars is the late-night version. Minimal Editorial prints cleanly.</p>
    <p>After you create, the public card is empty except for FREE SPACE. That is intentional. The fun of a 2027 bingo card maker is watching friends argue about which square you will actually live. If you would rather fill the grid yourself, switch to the bingo card generator and convert it into a friends card when you are ready.</p>
    <h2>What happens after you share</h2>
    <p>Friends open the public link, tap a dashed square, and write 2–80 characters. Links and contact details are blocked. Each browser can send a few predictions per card; that limit exists so one person cannot flood you. You approve or dismiss on the manage page. Approved text is what the rest of the world sees.</p>
    <p>Save the manage link. Bookmark it. Mail it to yourself. This site stores an owner key on that URL (in the hash, so it does not go out in Referer headers when you paste the public link). Another device can claim the same card if you open the manage URL there. If you only send the public link, the other device is just a visitor.</p>
    <p>From 1 January 2027, tap a filled square on the manage page to mark it complete. Lines use the classic bingo pattern, and FREE SPACE always counts.</p>
    <p>Need squares? Copy from 2027 bingo card ideas. Need rules in one page? Read how to play.</p>
  </div>
  <p class="miss-related"><a href={href("/generator")}>Use the generator instead</a><a href={href("/ideas")}>Need squares first?</a><a href={href("/templates")}>See templates</a></p>
</MissFrame>
