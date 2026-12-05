import { MissFrame } from "../components/MissFrame";
import { useHref } from "../locale";

export function EmptyCardPage() {
  const href = useHref();
  return (
    <MissFrame articleClass="gen-wrap">
      <h1>2027 bingo card</h1>
      <p className="miss-lead">This page opens from a public share link.</p>
      <div className="gen-frame card-frame">
        <div className="share-row">
          <input className="gen-input" readOnly value="" />
          <button className="miss-btn" type="button">Copy link</button>
        </div>
        <button className="miss-btn gen-wide" type="button">Share</button>
        <div hidden>
          <label className="gen-label" htmlFor="pred">Your prediction</label>
          <textarea className="gen-input gen-area" id="pred" maxLength={80} placeholder="They finally visit Japan" />
          <label className="gen-label" htmlFor="from">Your name (optional)</label>
          <input className="gen-input" id="from" type="text" maxLength={24} />
          <p className="err">Open a card from a share link, or create one.</p>
          <button className="miss-btn gen-wide" type="button">Send prediction</button>
        </div>
        <label className="gen-label" htmlFor="why">Report this card</label>
        <input className="gen-input" id="why" type="text" />
        <button className="miss-btn" type="button">Send report</button>
      </div>
      <div className="gen-prose">
        <p>Open this page from a public share link (<code>/b?r=</code> plus the card id). Tap a dashed square, write a short prediction, and send it. The owner decides what lands on the public 5×5. This page is not listed in search results because every card is personal. To start your own grid, <a href={href("/create")}>create a 2027 bingo card</a>.</p>
      </div>
    </MissFrame>
  );
}
