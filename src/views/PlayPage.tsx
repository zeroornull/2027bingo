import { MissFrame } from "../components/MissFrame";
import { useHref } from "../locale";

export function PlayPage() {
  const href = useHref();
  return (
    <MissFrame articleClass="gen-wrap">
      <p className="miss-kicker">Short rules</p>
      <h1>How to play 2027 Bingo</h1>
      <p className="miss-lead">Create, share, approve, then mark squares complete in 2027. FREE SPACE always counts.</p>
      <div className="gen-prose">
        <h2>The rules of this 2027 bingo card maker</h2>
        <ol className="rules">
          <li>Create a card with a nickname and a theme. The center square is FREE SPACE. It is already filled. You cannot write over it.</li>
          <li>Share the public link. Friends add predictions to empty squares. They do not need an account, an email, or an app install.</li>
          <li>Open the private manage link. Approve, dismiss, or write squares yourself. Only approved text shows on the public card.</li>
          <li>From 1 January 2027, mark squares complete on the manage page when they happen. Five in a row — across, down, or diagonal — is bingo. FREE SPACE counts for any line that includes the center.</li>
          <li>Each browser may only send a few predictions to the same card. That is anti-spam, not a moral judgment.</li>
          <li>Keep links, ads, and harassment off the squares. This site can hide a card after reports.</li>
          <li>The manage URL is the key. Anyone who has it can edit. Anyone who loses it cannot recover it from support, because there is no account.</li>
        </ol>
        <h2>What is not a rule</h2>
        <p>There is no prize table. There is no official list of “legal” predictions. There is no requirement to fill all twenty-four squares before January. A sparse card with sharp jokes is a better game than a crowded card of slogans.</p>
        <p>Blackout (every square complete) is a brag, not a separate mode. Diagonal lines count. The card does not auto-notify friends when you mark a square; send a screenshot if you want noise.</p>
        <p>If you want the social pitch instead of the rules, read 2027 predictions bingo. If you want squares, use bingo card ideas. When you are ready, create a card.</p>
      </div>
      <p className="home-cta">
        <a className="miss-btn" href={href("/create")}>Start a card</a>
      </p>
      <p className="miss-related">
        <a href={href("/predictions")}>Predictions bingo</a>
        <a href={href("/create")}>Create a card</a>
        <a href={href("/about")}>About</a>
      </p>
    </MissFrame>
  );
}
