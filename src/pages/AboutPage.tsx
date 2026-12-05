import { MissFrame } from "../components/MissFrame";
import { useHref } from "../locale";

export function AboutPage() {
  const href = useHref();
  return (
    <MissFrame articleClass="gen-wrap">
      <h1>About 2027 Bingo</h1>
      <div className="gen-prose">
        <h2>Why 2027 Bingo exists</h2>
        <p>2027 Bingo is a small, free 2027 bingo card maker. You let friends predict your year on a 5×5 grid, you keep the manage link, and you see what comes true. It runs in the browser. It does not ask you to sign up.</p>
        <p>The site is for group chats that already share photos of whiteboards and paper cards. A link is easier to pass around than a file, and a dashed empty square is a clearer invitation than a blank note.</p>
        <p>It is not a social network. There is no feed of strangers’ cards, no follower graph, and no official ranking of who “won” 2027. Public links are public on purpose. Do not put secrets, addresses, or anyone’s private life on a square you are about to screenshot.</p>
        <p>The product is the grid plus two URLs. Everything else — ideas, templates, this about page — exists so a search for a 2027 bingo card maker lands on something you can actually use in one sitting.</p>
        <p>We do not sell accounts. We do not require email to play. Analytics count visits; they do not store the text of your predictions as marketing profiles. Hosting is on Cloudflare. The service can change. Cards created after this rebuild start empty; older visitor cards from the previous stack were not copied.</p>
        <p>The name is literal. It is a bingo card for 2027, not a generic “year bingo” template farm and not a quiz about how well your friends know you. Those are fine products; they are not this one. Squares here are predictions about a person, approved by that person, played as bingo when the calendar actually turns.</p>
        <p>If that bargain is fine, create a card. If you want the rules in order, read how to play. Privacy details live on the privacy page. Templates and ideas exist so you can start from a look or a sentence instead of a blank grid. None of them are required. You can also write twenty-four inside jokes that would make no sense on this about page, and that is still a valid card.</p>
      </div>
      <p className="home-cta">
        <a className="miss-btn" href={href("/create")}>Create a card</a>
      </p>
      <p className="miss-related">
        <a href={href("/privacy")}>Privacy</a>
        <a href={href("/terms")}>Terms</a>
        <a href={href("/how-to-play")}>How to play</a>
      </p>
    </MissFrame>
  );
}
