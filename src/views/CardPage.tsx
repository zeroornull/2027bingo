import type { FormEvent } from "react";
import { BingoGrid } from "../components/BingoGrid";
import { PredictDialog } from "../components/PredictDialog";
import { ShareBar } from "../components/ShareBar";
import { useHref } from "../locale";
import type { Cell } from "../lib/bingo-core";
import type { PublicCard, PubUi } from "../types";

export function CardPage({
  slug,
  card,
  cells,
  ui,
  onContent,
  onName,
  onReason,
  onSubmit,
}: {
  slug: string;
  card: PublicCard;
  cells: Cell[];
  ui: PubUi;
  onContent: (value: string) => void;
  onName: (value: string) => void;
  onReason: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const href = useHref();
  const who = card.nickname === "you" ? "the" : "their";
  const from = `/create?from=${encodeURIComponent(slug)}`;
  return (
    <>
      <section className="bingo-frame sheet">
        <p className="bingo-kicker"><span>◆</span> The future is unwritten <span>◆</span></p>
        <h1 className="bingo-display lift card-title">{card.title || `${card.nickname}'s 2027 Bingo`}</h1>
        <p className="lede">What do you think will happen to {card.nickname} in 2027?</p>
        <p className="lede tight">Add your prediction to {who} bingo card!</p>
        <div className="grid-wrap"><BingoGrid cells={cells} interactive /></div>
        <p className="count">{card.filled} out of 24 predictions filled.{card.empty ? ` ${card.empty} squares still open.` : " Card is full."}</p>
        <button className="bingo-cta gap" type="button" data-action="predict">Make a prediction for {card.nickname}</button>
        <div className="gap"><ShareBar slug={slug} nickname={card.nickname} /></div>
        {ui.poster ? (
          <div className="mt3">
            <div className="pair">
              <button className="pill" type="button" data-poster="story">Story 1080×1920</button>
              <button className="pill" type="button" data-poster="post">Post 1080×1080</button>
            </div>
          </div>
        ) : null}
        {ui.thanks ? (
          <div className="thanks">
            <p className="ttl">Your prediction is in! ✨</p>
            <p className="mt1">Now let your friends predict YOUR 2027.</p>
            <a className="bingo-cta short mt3" href={href(from)}>Create My Own Bingo Card</a>
          </div>
        ) : (
          <p className="center mt4"><a className="bingo-ghost" href={href(from)}>Create your own 2027 Bingo ↗</a></p>
        )}
        <p className="fine">Public cards can be forwarded. Do not add private details.</p>
        <button className="tiny" type="button" data-action="report-toggle">Report abuse</button>
        {ui.report ? (
          <form className="report" data-report="1" onSubmit={(event) => event.preventDefault()}>
            <textarea className="field" data-field="reason" placeholder="What’s wrong?" value={ui.reason} onChange={(event) => onReason(event.target.value)} />
            <button className="pill" type="submit">Send report</button>
          </form>
        ) : null}
      </section>
      {ui.open ? (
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
          onContent={onContent}
          onName={onName}
          onSubmit={onSubmit}
        />
      ) : null}
    </>
  );
}
