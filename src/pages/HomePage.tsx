import { Fragment } from "react";
import { BingoGrid } from "../components/BingoGrid";
import { MissFrame } from "../components/MissFrame";
import { filledCount, type Cell } from "../lib/bingo-core";
import { useHref } from "../locale";

const FAQ: [string, string][] = [
  ["Is this 2027 bingo card maker free?", "Yes. No account, no paywall, and no email is required to create or share a card."],
  ["Do friends need to sign up?", "No. They open your public link, write a prediction, and can leave a name."],
  ["Who can see predictions?", "Only you see incoming predictions until you approve them onto the public card."],
  ["What if I lose the manage link?", "Save the private manage URL shown after you create a card. This site cannot reset a lost key."],
];

export function HomePage({ cells }: { cells: Cell[] }) {
  const href = useHref();
  const filled = filledCount(cells);
  return (
    <MissFrame articleClass="gen-wrap">
      <p className="miss-kicker">The year is still blank</p>
      <h1>2027 Bingo Card Maker</h1>
      <p className="miss-lead">Let friends predict your 2027 on a 5×5 card. You approve what stays public.</p>
      <div className="home-frame">
        <div className="home-paper">
          <BingoGrid cells={cells} interactive={false} who="friends" />
          <p className="home-count">{`${filled} of 24 squares filled. This demo is not saved — create a card to share it.`}</p>
          <p className="home-cta">
            <a className="miss-btn" href={href("/create")}>Create My 2027 Bingo</a>
          </p>
          <p className="home-sub">
            <a href={href("/generator")}>Make a custom bingo card</a>
          </p>
        </div>
      </div>
      <div className="gen-prose">
        <p>A 2027 bingo card maker is a 5×5 grid you share with people who actually know you. The center square is FREE SPACE. The other twenty-four squares start empty. Friends write short predictions — a job change, a trip, a chaotic haircut — and you decide what stays on the public card. Nothing here is a horoscope. It is a group chat that happens to look like a paper bingo board.</p>
        <h2>How a 2027 bingo card maker works</h2>
        <p>You create a card with a nickname and a look. The site gives you two links. The public one is safe to paste into a group. Friends open it on a phone, tap an empty square, and send a prediction. They do not make an account. You keep a private manage link; that link is the only key. If you lose it, this site cannot rebuild it, so save it before you close the tab.</p>
        <p>Incoming predictions wait for you. Approve the ones that belong on the year. Reject the rest. Only approved squares show on the public grid. From 1 January 2027 you can mark a square complete when it actually happens. Five in a row — across, down, or diagonal — counts as bingo. FREE SPACE counts in every line that crosses the middle.</p>
        <p>The maker is free. There is no paywall on create, share, or play. Hosting may pause a card after long inactivity, so treat the grid as a social game, not a vault. Screenshot anything you would be sad to lose.</p>
        <p>A useful card is one your group can finish in a lunch break. Nickname, theme, create, paste the public link, close the laptop. The manage link stays in your bookmarks. When three predictions arrive you approve them on the phone in the same skin you picked. That is the whole onboarding. There is no tutorial modal and no email drip.</p>
        <p>If you want to fill the squares yourself first, use the free 2027 bingo card generator. If you want a list to steal from, open 2027 bingo card ideas. If you only wanted the rules, skip ahead to how to play 2027 bingo.</p>
        <h2>2027 bingo card ideas you can steal</h2>
        <p>People search for a 2027 bingo card maker when they want squares that sound like a real year, not a corporate vision board. Steal a few to seed the grid, then let friends rewrite them:</p>
        <ul className="home-ideas">
          <li>Get a new job</li>
          <li>Fall in love</li>
          <li>Visit Japan</li>
          <li>Start a business</li>
          <li>Go viral</li>
          <li>Learn to cook</li>
        </ul>
        <p>Those six are a starting set. The ideas page has more than a hundred, grouped into career, travel, love, health, plot twists, and everyday life. A good square is specific enough to argue about in December and short enough to read on a phone. “Move abroad” is better than “be happy.” “Buy a plant and not kill it” is better than “grow as a person.”</p>
        <p>The card is still yours. Friends propose; you place. That is the whole product. If a friend writes something you would not put on a fridge, dismiss it. The public grid is the only version that should be screenshotted into a story. Dashed empty squares are an invitation; they are not a failure. A card with twelve sharp lines and twelve blanks is often funnier than a card stuffed with slogans.</p>
        <p>Search results for a 2027 bingo card maker are full of printable PDFs with the same twelve goals. This page is the other thing: a live grid with a public URL, an owner key, and a year attached to it. You can still print a screenshot. You cannot download someone else’s year and pretend it is yours — every card starts empty unless you type it.</p>
        <h2>Four looks for the same 5×5 grid</h2>
        <p>The grid is always twenty-five squares. The skin changes how it feels in a screenshot:</p>
        <ul className="home-ideas">
          <li>Cozy Vintage — cream paper and warm filled squares, close to a boxed board game.</li>
          <li>Y2K Pop — loud stickers and pink type.</li>
          <li>Midnight Stars — navy card, gold FREE SPACE.</li>
          <li>Minimal Editorial — black, white, easy to print.</li>
        </ul>
        <p>Pick one when you create a 2027 bingo card, or preview them on free 2027 bingo card templates. The memory of this site is the gold FREE SPACE stamp sitting in the middle of a garden-green page — one loud square, everything else quiet.</p>
        <p>Read how to play 2027 bingo if you want the rules without the marketing, or 2027 predictions bingo if you care about the social loop more than the grid itself.</p>
      </div>
      <p className="miss-related">
        <a href={href("/create")}>Create a 2027 bingo card</a>
        <a href={href("/ideas")}>2027 bingo card ideas</a>
        <a href={href("/how-to-play")}>How to play</a>
      </p>
      <section className="faq-block">
        <h2>Frequently asked questions</h2>
        {FAQ.map(([q, a]) => (
          <Fragment key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </Fragment>
        ))}
      </section>
    </MissFrame>
  );
}
