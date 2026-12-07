<script lang="ts">
  import { shareText } from "../lib/bingo-core";

  let { slug, nickname }: { slug: string; nickname: string } = $props();
  void nickname;
  const url = $derived(`${location.origin}/b/${slug}`);
  const text = $derived(shareText(url));
</script>

<div class="share">
  <button class="bingo-cta" type="button" data-action="native-share">Share my card</button>
  <div class="share-grid">
    <button class="pill" type="button" data-action="copy-link">Copy link</button>
    <a class="pill" data-action="whatsapp" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a>
    <a class="pill" data-action="telegram" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Telegram</a>
    <button class="pill" type="button" data-action="toggle-poster">Download</button>
  </div>
</div>
