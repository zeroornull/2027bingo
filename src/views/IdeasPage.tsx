import { MissFrame } from "../components/MissFrame";
import { useHref } from "../locale";
import type { Idea } from "../types";

export function IdeasPage({
  ideas,
  categories,
  query,
  onQuery,
}: {
  ideas: Idea[];
  categories: string[];
  query: string;
  onQuery: (value: string) => void;
}) {
  const href = useHref();
  const q = query.trim().toLowerCase();
  const groups = categories
    .map((category) => ({
      category,
      items: ideas.filter((item) => item.category === category && (!q || item.text.toLowerCase().includes(q))),
    }))
    .filter((group) => group.items.length);
  return (
    <MissFrame articleClass="gen-wrap">
      <p className="miss-kicker">Steal a square</p>
      <h1>2027 Bingo Card Ideas</h1>
      <p className="miss-lead">More than a hundred original predictions. Copy a line, then let friends rewrite it.</p>
      <label className="gen-label">Search ideas</label>
      <input className="gen-input" data-field="ideasQ" placeholder="japan, job, cat" value={query} onChange={(event) => onQuery(event.target.value)} />
      <div className="ideas">
        {groups.map((group) => (
          <section className="idea-group" key={group.category}>
            <h2 className="idea-cat">{group.category}</h2>
            <ul className="idea-list">
              {group.items.map((item) => (
                <li className="idea-row" key={item.text}>{item.text}<button className="copy" type="button" data-copy={item.text}>Copy</button></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="gen-prose">
        <h2>How to use 2027 bingo card ideas</h2>
        <p>These 2027 bingo card ideas are prompts, not a script. Copy a line onto a square, then let friends rewrite it so it sounds like your year. A card full of generic goals is a poster. A card full of specific, slightly rude guesses is a game.</p>
        <p>Keep each square under eighty characters. Prefer verbs. Prefer things a friend could witness. “Start therapy” is a square. “Be healthier” is not. “Miss a train dramatically” is a square. “Travel more” is not.</p>
        <p>Mix categories. A grid that is only career squares feels like a performance review. A grid that is only plot twists feels like a soap opera. The mix is the joke: one promotion, one plant, one city, one haircut.</p>
        <p>When you have a shortlist, create a 2027 bingo card and leave most squares empty so friends can fight over them. If you already know twenty-four lines, paste them into the generator.</p>
        <p>The list above is original to this site. It is not scraped from another maker. If a line does not fit your life, skip it. The 2027 bingo card maker still works with a grid of inside jokes that would make no sense on a stranger’s phone.</p>
      </div>
      <section className="faq-block"><h2>Frequently asked questions</h2><h3>Can I copy these 2027 bingo card ideas onto my card?</h3><p>Yes. Copy a line, then place it on a square in the generator or wait for friends to send their own.</p><h3>Are these ideas reused from other sites?</h3><p>No. This list was written for this 2027 bingo card maker.</p></section>
      <p className="home-cta ideas-cta"><a className="miss-btn" href={href("/create")}>Add ideas to a bingo card</a></p>
    </MissFrame>
  );
}
