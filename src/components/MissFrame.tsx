import type { ReactNode } from "react";
import { useHref } from "../locale";

function MissHeader() {
  const href = useHref();
  return (
    <header className="miss-bar">
      <div className="miss-row">
        <a className="miss-brand" href={href("/")}><img src="/missing-icon.svg" width={32} height={32} alt="" />{"2027 Bingo"}</a>
        <nav className="miss-nav">
          <a href={href("/create")}>Create a card</a>
          <a href={href("/ideas")}>Bingo card ideas</a>
          <a href={href("/how-to-play")}>How to play</a>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  const href = useHref();
  return (
    <footer className="site-footer">
      <div className="row">
        <p>Free 2027 bingo cards for friends. No account.</p>
        <nav aria-label="Legal">
          <a href={href("/about")}>About</a>
          <a href={href("/privacy")}>Privacy</a>
          <a href={href("/terms")}>Terms</a>
          <a href={href("/templates")}>Templates</a>
        </nav>
      </div>
    </footer>
  );
}

export function MissFrame({ articleClass, bare = false, children }: { articleClass: string; bare?: boolean; children: ReactNode }) {
  if (bare) {
    return (
      <div className="miss">
        <MissHeader />
        <article className={articleClass}>{children}</article>
      </div>
    );
  }
  return (
    <div className="miss">
      <a className="skip" href="#main">Skip to content</a>
      <MissHeader />
      <article id="main" className={articleClass}>{children}</article>
      <SiteFooter />
    </div>
  );
}
