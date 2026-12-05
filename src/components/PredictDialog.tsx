import type { FormEvent } from "react";

export function PredictDialog({
  title,
  hint,
  owner,
  content,
  name,
  ideas,
  err,
  busy,
  label,
  onContent,
  onName,
  onSubmit,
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
  onContent: (value: string) => void;
  onName: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="modal-back" data-close="1">
      <form className="bingo-frame modal" data-dialog="1" onSubmit={onSubmit}>
        <button type="button" className="modal-x" data-dismiss="1" aria-label="Close">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
        </button>
        <div className="modal-head">
          <h2 className="bingo-display">{title}</h2>
          <p className="hint">{hint}</p>
        </div>
        <textarea className="field" data-field="predict" maxLength={80} placeholder="Fall in love, visit Japan, get a cat…" value={content} onChange={(event) => onContent(event.target.value)} />
        <div className="suggest">
          {ideas.map((idea) => (
            <button type="button" data-idea={idea} key={idea}>{idea}</button>
          ))}
        </div>
        {owner ? null : (
          <input className="field" data-field="who" maxLength={24} placeholder="Your name (optional)" value={name} onChange={(event) => onName(event.target.value)} />
        )}
        {err ? <p className="err">{err}</p> : null}
        <div className="modal-foot">
          <button className="modal-save" type="submit" disabled={busy || content.trim().length < 2}>{label}</button>
        </div>
      </form>
    </div>
  );
}
