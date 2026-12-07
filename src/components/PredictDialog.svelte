<script lang="ts">
  let {
    title,
    hint,
    owner,
    content,
    name,
    ideas,
    err,
    busy,
    label,
  }: {
    title: string;
    hint: string;
    owner: boolean;
    content: string;
    name: string;
    ideas: string[];
    err: string;
    busy: boolean;
    label: string;
  } = $props();
</script>

<div class="modal-back" data-close="1">
  <form class="bingo-frame modal" data-dialog="1">
    <button type="button" class="modal-x" data-dismiss="1" aria-label="Close">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
    </button>
    <div class="modal-head">
      <h2 class="bingo-display">{title}</h2>
      <p class="hint">{hint}</p>
    </div>
    <textarea class="field" data-field="predict" maxlength={80} placeholder="Fall in love, visit Japan, get a cat…" value={content}></textarea>
    <div class="suggest">
      {#each ideas as idea (idea)}
        <button type="button" data-idea={idea}>{idea}</button>
      {/each}
    </div>
    {#if !owner}
      <input class="field" data-field="who" maxlength={24} placeholder="Your name (optional)" value={name} />
    {/if}
    {#if err}<p class="err">{err}</p>{/if}
    <div class="modal-foot">
      <button class="modal-save" type="submit" disabled={busy || content.trim().length < 2}>{label}</button>
    </div>
  </form>
</div>
