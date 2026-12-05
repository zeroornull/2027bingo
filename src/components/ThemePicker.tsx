import { THEME_META, THEMES } from "../lib/bingo-core";

export function ThemePicker({ value }: { value: string }) {
  return (
    <div className="theme-grid">
      {THEMES.map((id) => {
        const meta = THEME_META[id];
        return (
          <button type="button" className={id === value ? "theme-opt on" : "theme-opt"} data-theme={id} key={id}>
            <b>{meta.name}</b>
            <span>{meta.blurb}</span>
          </button>
        );
      })}
    </div>
  );
}
