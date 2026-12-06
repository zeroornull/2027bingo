import type { FormEvent } from "react";
import { BingoGrid } from "../components/BingoGrid";
import { PredictDialog } from "../components/PredictDialog";
import { ShareBar } from "../components/ShareBar";
import { ThemePicker } from "../components/ThemePicker";
import type { Cell } from "../lib/bingo-core";
import type { ManageCard, ManUi } from "../types";

export function ManageGate({ ui, onKey }: { ui: ManUi; onKey: (value: string) => void }) {
  return (
    <section className="bingo-frame sheet" style={{ maxWidth: "28rem" }}>
      <h1 className="bingo-display gate-title">Restore manage access</h1>
      <p className="hint-left">Paste the private key from your access link. It never goes into the page URL after restore.</p>
      <input className="field mt4" data-field="key" placeholder="Private key" value={ui.key} onChange={(event) => onKey(event.target.value)} />
      {ui.err ? <p className="err">{ui.err}</p> : null}
      <button className="bingo-cta gap" type="button" data-action="unlock">Unlock card</button>
    </section>
  );
}

export function ManagePage({
  slug,
  card,
  cells,
  ui,
  onNick,
  onContent,
  onSubmit,
}: {
  slug: string;
  card: ManageCard;
  cells: Cell[];
  ui: ManUi;
  onNick: (value: string) => void;
  onContent: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const waiting = card.incoming || [];
  return (
    <>
      <section className="bingo-frame sheet">
        <p className="bingo-kicker">Your private dashboard</p>
        <h1 className="bingo-display lift">{card.title}</h1>
        <p className="lede">{card.filled} / 24 filled · {waiting.length} waiting</p>
        <div className="grid-wrap"><BingoGrid cells={cells} interactive /></div>
        <div className="mt5"><ShareBar slug={slug} nickname={card.nickname} /></div>
        <div className="mt3">
          <div className="pair">
            <button className="pill" type="button" data-poster="story">Story 1080×1920</button>
            <button className="pill" type="button" data-poster="post">Post 1080×1080</button>
          </div>
        </div>
        <div className="note">
          <p className="ttl">Save your private access link</p>
          <p>{card.recoveryHint}</p>
          <button className="linkish" type="button" data-action="copy-private">Copy private link</button>
        </div>
      </section>
      <h2 className="bingo-display subhead">Incoming predictions</h2>
      <div className="block stack">
        {waiting.length ? waiting.map((item) => (
          <article className="bingo-frame incoming" key={item.id}>
            <p className="ttl">{item.content}</p>
            <p className="who">{item.contributorName || "Anonymous"}</p>
            <div className="row">
              <button className="mini go" type="button" data-mod="approve" data-id={item.id}>Approve</button>
              <button className="mini stop" type="button" data-mod="reject" data-id={item.id}>Reject</button>
            </div>
          </article>
        )) : <p className="hint-left">Nothing waiting. Share the public link.</p>}
      </div>
      <h2 className="bingo-display subhead">Edit card</h2>
      <section className="block edit-card">
        <label className="lbl next">Nickname</label>
        <input className="field" data-field="nick" value={ui.nick} onChange={(event) => onNick(event.target.value)} />
        <div className="mt3"><ThemePicker value={card.theme} /></div>
        <button className="pill mt3" type="button" data-action="save-card">Save changes</button>
        <p className="hint-left mt4">{card.completionOpen ? "Tap a filled square to mark it completed for 2027." : "Marking predictions complete opens on January 1, 2027."}</p>
        {ui.err ? <p className="err">{ui.err}</p> : null}
        <button className="danger" type="button" data-action="delete-card">Delete card</button>
      </section>
      {ui.open ? (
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
          onContent={onContent}
          onName={() => {}}
          onSubmit={onSubmit}
        />
      ) : null}
    </>
  );
}
