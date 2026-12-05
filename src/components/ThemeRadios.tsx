import { THEME_META, THEMES, type ThemeId } from "../lib/bingo-core";

export function ThemeRadios({ value, onChange }: { value: string; onChange: (id: ThemeId) => void }) {
  return (
    <div className="gen-themes">
      {THEMES.map((id) => (
        <label key={id} data-theme={id}><input type="radio" name="theme" value={id} checked={id === value} onChange={() => onChange(id)} /> {THEME_META[id].name}</label>
      ))}
    </div>
  );
}
