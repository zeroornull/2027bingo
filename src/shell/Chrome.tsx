import type { ReactNode } from "react";
import { useHref } from "../locale";

const LINKS: [string, string][] = [
  ["/create", "Create"],
  ["/ideas", "Ideas"],
  ["/generator", "Generator"],
  ["/how-to-play", "How to play"],
];

const FOOT: [string, string][] = [
  ["/ideas", "Ideas"],
  ["/templates", "Templates"],
  ["/predictions", "Predictions"],
  ["/about", "About"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
];

export function Chrome({ theme, toast, children }: { theme: string; toast: string; children: ReactNode }) {
  const href = useHref();
  return (
    <div className="bingo-app" data-bingo-theme={theme}>
      <header className="shell topbar">
        <a className="bingo-display brand" href={href("/")}>2027 Bingo</a>
        <nav className="nav">
          {LINKS.map(([path, label]) => (
            <a className="bingo-ghost" href={href(path)} key={path}>{label}</a>
          ))}
        </nav>
        <a className="make" href={href("/create")}>Make yours</a>
      </header>
      <main className="shell page">{children}</main>
      <footer className="shell foot">
        <nav>
          {FOOT.map(([path, label]) => (
            <a className="bingo-ghost" href={href(path)} key={path}>{label}</a>
          ))}
        </nav>
        <p>Free to use. No sign-up. Built for friends, not ads.</p>
      </footer>
      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
