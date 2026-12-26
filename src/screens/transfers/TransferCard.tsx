import type { ReactNode } from "react";
import { firstClick, FootPlayer, formatWon, LinkGo, NONE, OutlinedKey, orNone, pct, PlayerName, pointsOrNone, PriceMove, QuietMark, ShirtTile, WON_PER_M } from "../../parts";
import { cardGo } from "../../paths";
import type { CardFacts, CardSeriesFacts } from "./card";
import type { ListPlayer } from "./plan";
import { WORDS } from "./words";

/** The card's one key: `× Sell` one of yours, `+ Buy` one from the list, `Put back` the player just sold. */
export type CardKey = "sell" | "buy" | "putBack";

/** Each key's mark and its word. */
const KEYS = { sell: { mark: "cross", word: WORDS.sell }, buy: { mark: "plus", word: WORDS.buy }, putBack: { mark: "back", word: WORDS.putBack } } as const;

interface CardProps {
  player: ListPlayer;
  does: CardKey;
  onKey: () => void;
}

/** His one key and the link to his full card: what the strip ends with, and all a phone's foot row holds. */
function Keys({ player: p, does, onKey }: CardProps) {
  return (
    <>
      <LinkGo go={cardGo(p.id, p.role === "coach")}>{WORDS.fullCard}</LinkGo>
      <OutlinedKey quiet className="transfers__card-key" onClick={firstClick(onKey)}>
        <QuietMark mark={KEYS[does].mark} /> {KEYS[does].word}
      </OutlinedKey>
    </>
  );
}

/** One figure on the strip, its name over it. */
const Figure = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt>{label}</dt>
    <dd className="num">{children}</dd>
  </div>
);

/**
 * The player's card, one strip under the bench as wide as the squad (approved/transfers/, What binds 14): his shirt,
 * team bar, code and name, his price and the amount of its last move; Points, Owned and Next 3; Full card › and his
 * one key. `series` is his next 3 off the server. Not drawn on a phone.
 */
export function TransferCard({ facts, series, ...props }: CardProps & { facts?: CardFacts; series?: CardSeriesFacts }) {
  const { team, name, priceWon, stats } = props.player;
  const move = facts?.priceMoveWon;
  const next3 = (series ?? facts)?.next3 ?? [];
  return (
    <section className="transfers__card" aria-label={`${team} ${name}`}>
      <ShirtTile team={team} size="strip" className="transfers__card-shirt" />
      <div className="transfers__card-who">
        <PlayerName team={team} name={name} />
        <p className="transfers__card-price">
          <b className="num">{formatWon(priceWon)}</b>
          {move !== undefined && <PriceMove money={move / WON_PER_M} asMoney className="transfers__card-move" />}
        </p>
      </div>
      <dl className="transfers__card-figures">
        <Figure label={WORDS.points}>{pointsOrNone(stats?.points)}</Figure>
        <Figure label={WORDS.owned}>{orNone(stats?.ownedPct ?? null, pct)}</Figure>
        <Figure label={WORDS.next3}>{next3.map((one) => one.opponent).join(", ") || NONE}</Figure>
      </dl>
      <div className="transfers__card-keys">
        <Keys {...props} />
      </div>
    </section>
  );
}

/** The phone's one row for a tapped player, in the foot of the window in the card's place: his key and his full card. */
export function TransferFoot(props: CardProps) {
  return (
    <FootPlayer team={props.player.team} name={props.player.name}>
      <Keys {...props} />
    </FootPlayer>
  );
}
