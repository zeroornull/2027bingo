import { MissFrame } from "../components/MissFrame";

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return (
    <MissFrame articleClass="gen-wrap legal-wrap">
      <h1>{privacy ? "Privacy" : "Terms"}</h1>
      <p className="legal-updated">Updated December 5, 2026</p>
      <div className="gen-prose">
        {privacy ? (
          <>
            <p>2027 Bingo does not require an account. When you create a card we store the nickname, theme, title, and the predictions you and your friends type. Owner access uses a private manage link with a key in the URL hash. We cannot see that hash in ordinary server logs the way we see a query string, but anyone who has the full manage URL can edit the card.</p>
            <p>Public links show approved squares. Incoming predictions wait on the manage page until you approve them. Anyone with the public URL can view the approved grid. Anyone with the manage URL can change it.</p>
            <p>This site uses a browser cookie so the same device stays the same anonymous player. That cookie is how we cap how many cards and predictions one browser can create in a day. It is not an advertising profile.</p>
            <p>Page-view analytics run on this site so we can see which pages are used. Analytics events are not supposed to include prediction text, nicknames, or manage keys. Do not paste a manage URL into a public page if you want it to stay private.</p>
            <p>You can delete a card from the manage page. Reports of abuse are stored so obviously harmful cards can be hidden. Hosting is on Cloudflare. Network logs may include IP addresses for security and rate limits.</p>
            <p>If you sign into an optional member feature later, that account can carry player data across devices. You can skip that entirely and keep using the manage link. We do not collect email unless you later opt into a feature that needs it.</p>
            <p>This policy is for a small independent product. It is not legal advice. The terms page covers acceptable use.</p>
          </>
        ) : (
          <>
            <p>2027 Bingo is a free entertainment website. You use it as-is, without a warranty that a card, link, or prediction will be stored forever. Hosting, spam limits, and the 2027 complete-square date can change.</p>
            <p>Do not submit illegal content, harassment, or sexual content involving minors. Do not try to scrape, spam, or break rate limits. We may hide or delete cards and predictions, including after other visitors report them.</p>
            <p>You are responsible for the private manage link. If you share it, the recipient can edit the card. If you lose it, we cannot reset it, because the product does not use accounts by default.</p>
            <p>Predictions are user-generated. They are not advice, medical claims, or a contract. Do not put passwords, official documents, or other people’s private data on a bingo square.</p>
            <p>The 2027 bingo card maker is offered as an independent project. Features may appear or disappear. If you need a copy of a card, screenshot it.</p>
            <p>See privacy for how nicknames, predictions, and analytics are stored.</p>
          </>
        )}
      </div>
    </MissFrame>
  );
}
