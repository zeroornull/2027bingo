import type { Cell } from "../lib/bingo-core";

function glyphChar(name: string) {
  if (name === "star") return "★";
  if (name === "heart") return "♡";
  if (name === "sun") return "☀";
  if (name === "diamond") return "✦";
  return name || "";
}

export function BingoGrid({ cells, interactive = false, who = "" }: { cells: Cell[]; interactive?: boolean; who?: string }) {
  return (
    <div className="bingo-grid">
      {cells.map((cell) => {
        const clickable = interactive && !cell.isFree;
        const cls = [
          "bingo-cell",
          `bingo-cell-${cell.tone}`,
          cell.isCompleted && !cell.isFree ? "bingo-cell-done" : "",
          cell.line ? "bingo-cell-line" : "",
          clickable ? "cursor-pointer" : "cursor-default",
        ].filter(Boolean).join(" ");
        const labelCls = cell.isFree ? "cell-label caps" : "cell-label";
        return (
          <button
            key={cell.position}
            type="button"
            className={cls}
            disabled={!interactive || cell.isFree}
            data-cell={cell.position}
            title={cell.content || "Add a prediction"}
          >
            {!cell.content ? <span className="plus">+</span> : who ? (
              <>
                <span className={labelCls}>{cell.content}</span>
                {cell.isFree ? null : <span className="who">{who}</span>}
              </>
            ) : (
              <>
                <span className={labelCls}>{cell.content}</span>
                <span className={cell.isFree ? "glyph free-glyph" : "glyph"}>{glyphChar(cell.isFree ? "star" : cell.glyph)}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
