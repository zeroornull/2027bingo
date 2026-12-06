import { MissFrame } from "../components/MissFrame";
import { useHref } from "../locale";

export function PredictionsPage() {
  const href = useHref();
  return (
    <MissFrame articleClass="gen-wrap">
      <p className="miss-kicker">Not a horoscope</p>
      <h1>2027 Predictions Bingo</h1>
      <p className="miss-lead">Ask people who know you what they think will happen next year, then play it as bingo.</p>
      <div className="gen-prose">
        <h2>2027 predictions bingo is a social game</h2>
        <p>2027 predictions bingo is not a fortune machine and it is not a New Year resolution tracker. It is a way to ask the people who already know your tells: what do you think will actually happen to me next year?</p>
        <p>Friends submit short lines. You place the ones that belong on the public 5×5. In 2027 you mark what came true. The fun is the gap — the square everyone was sure about that never happened, and the square one quiet friend wrote that did.</p>
        <p>That loop is why this 2027 bingo card maker exists. An ideas list is a menu. Predictions bingo is dinner with people who will still be in the group chat in December.</p>
        <h2>How it differs from filling the card yourself</h2>
        <p>If you type all twenty-four squares, you are writing a vision board with bingo lines. That is fine; the generator is built for it. Predictions bingo starts emptier. You create the card, send the public link, and wait. The manage page is your kitchen counter. Approve, dismiss, move on.</p>
        <p>Do not treat pending text as public until you approve it. The public grid is the only version friends should screenshot. The private manage link can edit the card; keep it off story posts.</p>
        <p>There is no prize. There is no leaderboard of “who predicted you.” If you want a score, count bingo lines on 31 December 2027 and argue in the chat. That is the whole sport.</p>
        <p>Start with Create My 2027 Bingo, steal a few bingo card ideas if the grid feels too blank, and read how to play so nobody is surprised that FREE SPACE counts.</p>
      </div>
      <p className="home-cta">
        <a className="miss-btn" href={href("/create")}>Make predictions with friends</a>
      </p>
      <p className="miss-related">
        <a href={href("/create")}>Create a 2027 bingo card</a>
        <a href={href("/ideas")}>2027 bingo card ideas</a>
        <a href={href("/how-to-play")}>How to play</a>
      </p>
    </MissFrame>
  );
}
