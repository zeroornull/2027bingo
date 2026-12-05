import { MissFrame } from "../components/MissFrame";
import { useHref } from "../locale";

export function TemplatesPage() {
  const href = useHref();
  return (
    <MissFrame articleClass="gen-wrap">
      <p className="miss-kicker">Same grid, four skins</p>
      <h1>Free 2027 Bingo Card Templates</h1>
      <p className="miss-lead">Four looks, one 5×5. Pick a skin when you create the card — nothing to pay for.</p>
      <div className="gen-prose">
        <h2>What you actually get on a template</h2>
        <p>A 2027 bingo card template here is a skin, not a locked PDF. Every template uses the same 5×5 rules: twenty-four writable squares, one FREE SPACE, friend predictions, owner approval. You pick a look when you create the card. You can still screenshot it, still share a link, still play through 2027.</p>
        <h3>Cozy Vintage</h3>
        <p>Cream squares, soft fills, a paper-board mood. This is the default for a reason: it looks like something you could slide out of a game box. Filled cells pick up sand, sage, blush, and lilac tints so a finished card does not read as a spreadsheet.</p>
        <h3>Y2K Pop</h3>
        <p>Pink stickers, louder type, a chat-screenshot energy. Use it when the group already talks in stickers. The grid is the same; the photo in the chat will not be.</p>
        <h3>Midnight Stars</h3>
        <p>Navy field, light ink, a gold FREE SPACE. This is the night-bus version of the same 2027 bingo card maker. It is still readable on a phone if you keep predictions short.</p>
        <h3>Minimal Editorial</h3>
        <p>Black, white, print-first. If you want the card on a fridge, start here. There is no paid “print pack.” Screenshot and print from the phone.</p>
        <p>All four are free. None of them change moderation, owner keys, or bingo lines. After you pick one, you still need friends — or you still need the generator if you are filling the year yourself.</p>
        <p>Create from the button on this page, or go straight to Create My 2027 Bingo. If you are still collecting lines, sit with 2027 bingo card ideas first.</p>
      </div>
      <p className="home-cta">
        <a className="miss-btn" href={href("/create")}>Use a template</a>
      </p>
      <p className="miss-related">
        <a href={href("/create")}>Create a 2027 bingo card</a>
        <a href={href("/ideas")}>2027 bingo card ideas</a>
        <a href={href("/how-to-play")}>How to play</a>
      </p>
    </MissFrame>
  );
}
