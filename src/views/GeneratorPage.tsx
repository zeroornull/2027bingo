import { openPositions, shapeCells, type ThemeId } from "../lib/bingo-core";
import { BingoGrid } from "../components/BingoGrid";
import { MissFrame } from "../components/MissFrame";
import { ThemeRadios } from "../components/ThemeRadios";
import { useHref } from "../locale";

export function GeneratorPage({
  title,
  nickname,
  theme,
  map,
  edit,
  draft,
  error,
  busy,
  onTitle,
  onNickname,
  onDraft,
  onTheme,
}: {
  title: string;
  nickname: string;
  theme: string;
  map: Record<number, string>;
  edit: number | null;
  draft: string;
  error: string;
  busy: boolean;
  onTitle: (value: string) => void;
  onNickname: (value: string) => void;
  onDraft: (value: string) => void;
  onTheme: (id: ThemeId) => void;
}) {
  const href = useHref();
  const cells = shapeCells(
    openPositions()
      .filter((position) => map[position])
      .map((position) => ({
        id: `g-${position}`,
        position,
        content: map[position],
        contributorName: nickname,
        isCompleted: false,
      })),
  );
  return (
    <MissFrame articleClass="gen-wrap generator-wrap">
      <p className="miss-kicker">Write the year first</p>
      <h1>Free 2027 Bingo Card Generator</h1>
      <p className="miss-lead">Fill the 5×5 yourself, then convert it into a card friends can still add to.</p>
      <div className="gen-frame">
        <label className="gen-label">Title</label>
        <input className="gen-input" data-field="title" value={title} onChange={(event) => onTitle(event.target.value)} />
        <label className="gen-label">Nickname</label>
        <input className="gen-input" data-field="genName" value={nickname} onChange={(event) => onNickname(event.target.value)} />
        <p className="gen-label">Theme</p>
        <ThemeRadios value={theme} onChange={onTheme} />
        <div className="gen-board"><BingoGrid cells={cells} interactive who="friends" /></div>
        <label className="gen-label">Selected square</label>
        <textarea className="gen-input gen-area" data-field="draft" maxLength={80} placeholder="Tap a square, then write it here" value={draft} onChange={(event) => onDraft(event.target.value)} />
        <button className="miss-btn" type="button" data-action="save-square" disabled={edit == null}>Write this square</button>
        <p className="gen-muted">Squares stay in this browser until you turn the grid into a shareable card.</p>
        <p className="err">{error}</p>
        <button className="miss-btn gen-wide" type="button" data-action="convert" disabled={busy}>Turn this into a friends card</button>
      </div>
      <div className="gen-prose">
        <h2>Fill the grid yourself, then share it</h2>
        <p>The generator is the same 5×5 2027 bingo card maker with the friends loop turned off until you say so. Tap a square, write the year you actually want on paper, and keep going until twenty-four squares feel right. The center stays FREE SPACE. Nothing is uploaded while you edit; the grid lives in this browser.</p>
        <p>When the card looks finished you can turn it into a friends card. That step creates a public link and a private manage link, same as Create My 2027 Bingo. Friends can still propose extra squares for empty cells. If you filled every square, they are here to watch the year, not to write it.</p>
        <p>Use the generator when you already know the jokes. Use create-and-share when you want the group chat to invent them. Both paths are free. Neither asks for email.</p>
        <p>A practical way to work: steal ten lines from bingo card ideas, write ten that only your friends would understand, and leave four empty for people who will be louder than you in the group. Titles can be “Maya’s 2027” or “the house chat.” Themes match the templates page — Cozy Vintage, Y2K Pop, Midnight Stars, Minimal Editorial.</p>
        <p>This is still a 2027 bingo card maker, not a printable PDF factory. You can screenshot the grid. If you need a paper copy, the editorial skin is the easiest to print from a phone. The gold FREE SPACE stamp is supposed to be the one thing that survives a screenshot in a dark chat.</p>
        <p>Rules stay the same after you convert: you approve public squares, you keep the manage link, bingo lines open in 2027. Read how to play 2027 bingo before you send anything you would not want on a fridge.</p>
      </div>
      <p className="miss-related"><a href={href("/create")}>Create a 2027 bingo card</a><a href={href("/ideas")}>2027 bingo card ideas</a><a href={href("/how-to-play")}>How to play</a></p>
    </MissFrame>
  );
}
