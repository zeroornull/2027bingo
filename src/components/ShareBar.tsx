import { shareText } from "../lib/bingo-core";

function cardUrl(slug: string) {
  return `${location.origin}/b/${slug}`;
}

export function ShareBar({ slug, nickname }: { slug: string; nickname: string }) {
  void nickname;
  const url = cardUrl(slug);
  const text = shareText(url);
  return (
    <div className="share">
      <button className="bingo-cta" type="button" data-action="native-share">Share my card</button>
      <div className="share-grid">
        <button className="pill" type="button" data-action="copy-link">Copy link</button>
        <a className="pill" data-action="whatsapp" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="pill" data-action="telegram" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Telegram</a>
        <button className="pill" type="button" data-action="toggle-poster">Download</button>
      </div>
    </div>
  );
}
