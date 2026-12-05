import { MissFrame } from "../components/MissFrame";

export function EmptyManagePage() {
  return (
    <MissFrame articleClass="gen-wrap">
      <h1>Manage your card</h1>
      <p className="miss-lead">Private page. Do not send this URL to the group chat.</p>
      <div className="gen-frame manage-frame">
        <p className="gen-muted">Private manage page. Do not send this URL — it is the key to the card. Share the public link instead.</p>
        <div className="share-row">
          <input className="gen-input" readOnly value="" />
          <button className="miss-btn" type="button">Copy public link</button>
        </div>
        <h2 className="idea-cat">Incoming predictions</h2>
        <label className="gen-label" htmlFor="own">Write a square yourself</label>
        <textarea className="gen-input gen-area" id="own" maxLength={80} />
        <label className="gen-label" htmlFor="slot">Empty square number (1–25, skip the center)</label>
        <input className="gen-input" id="slot" inputMode="numeric" placeholder="3" />
        <button className="miss-btn" type="button">Place on card</button>
        <p className="err">Missing card id.</p>
        <button className="miss-btn" type="button">Delete this card</button>
      </div>
      <div className="gen-prose">
        <p>This is the private manage page for a 2027 bingo card. Bookmark the full URL before you close the tab. Send friends the public link, not this one. You can approve incoming predictions, write squares yourself, mark squares complete after 1 January 2027, and delete the card. Lost manage links cannot be reset.</p>
      </div>
    </MissFrame>
  );
}
