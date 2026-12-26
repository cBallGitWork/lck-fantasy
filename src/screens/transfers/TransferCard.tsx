import type { ReactNode } from "react";
import { DOT, firstClick, FootPlayer, formatWon, LinkGo, NONE, oneDecimal, OutlinedKey, orNone, pct, PlayerName, pointsOrNone, PriceMove, QuietMark, ShirtTile, WON_PER_M } from "../../parts";
import { cardGo } from "../../paths";
import type { CardFacts, CardSeriesFacts } from "./card";
import type { ListPlayer, SquadPlayer } from "./plan";
import { WORDS } from "./words";

/** The card's one key: `× Sell` one of yours, `+ Buy` one from the list, `Put back` the player just sold. */
export type CardKey = "sell" | "buy" | "putBack";

/** Each key's mark and its word. */
const KEYS = { sell: { mark: "cross", word: WORDS.sell }, buy: { mark: "plus", word: WORDS.buy }, putBack: { mark: "back", word: WORDS.putBack } } as const;

interface CardProps {
  /** One of yours comes with what he cost. */
  player: ListPlayer & Pick<Partial<SquadPlayer>, "bought">;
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
const Figure = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) => (
  <div className={className}>
    <dt>{label}</dt>
    <dd className="num">{children}</dd>
  </div>
);

/** His next 3, the week's own then the week after's past a dot: `KT, GEN · DK`. */
const nextLine = (next3: readonly { opponent: string }[], thisWeek: number) =>
  [next3.slice(0, thisWeek), next3.slice(thisWeek)].map((part) => part.map((one) => one.opponent).join(", ")).filter(Boolean).join(DOT) || NONE;

/**
 * The player's card, one strip under the bench as wide as the squad (approved/transfers/, What binds 14): his shirt,
 * team bar, code and name, Full card › and his one key; then one of yours has what he sells for, what he cost and his
 * price now, anyone else his price, each with its last move; past a rule Points, Form, Owned and Next 3, which goes
 * where there is no room. `series` is his next 3 off the server, `thisWeek` how many of them are this week's. Not drawn on a phone.
 */
export function TransferCard({ facts, series, thisWeek, ...props }: CardProps & { facts?: CardFacts; series?: CardSeriesFacts; thisWeek: number }) {
  const { team, name, priceWon, stats, bought } = props.player;
  const move = facts?.priceMoveWon;
  const next3 = (series ?? facts)?.next3 ?? [];
  return (
    <section className="transfers__card" aria-label={`${team} ${name}`}>
      <ShirtTile team={team} size="strip" className="transfers__card-shirt" />
      <div className="transfers__card-who">
        <PlayerName team={team} name={name} />
      </div>
      <div className="transfers__card-keys">
        <Keys {...props} />
      </div>
      <dl className="transfers__card-figures">
        {bought && (
          <>
            <Figure label={WORDS.sellsFor} className="transfers__card-sells">
              {formatWon(priceWon)}
            </Figure>
            <Figure label={WORDS.paid}>{formatWon(bought.paidWon)}</Figure>
          </>
        )}
        <Figure label={bought ? WORDS.priceNow : WORDS.price} className="transfers__card-price">
          {formatWon(bought?.nowWon ?? priceWon)}
          {move !== undefined && <PriceMove money={move / WON_PER_M} asMoney className="transfers__card-move" />}
        </Figure>
        <Figure label={WORDS.points}>{pointsOrNone(stats?.points)}</Figure>
        <Figure label={WORDS.form}>{orNone(stats?.form ?? null, oneDecimal)}</Figure>
        <Figure label={WORDS.owned}>{orNone(stats?.ownedPct ?? null, pct)}</Figure>
        <Figure label={WORDS.next3}>{nextLine(next3, thisWeek)}</Figure>
      </dl>
    </section>
  );
}

/** The phone's one row for a tapped player, in the foot of the window in the card's place: one of yours with what he sells for over what he cost, then his full card and his key. */
export function TransferFoot(props: CardProps) {
  const { team, name, priceWon, bought } = props.player;
  return (
    <FootPlayer team={team} name={name}>
      {bought && (
        <span className="transfers__foot-money num">
          <b>
            {WORDS.sells} {formatWon(priceWon)}
          </b>
          <span>
            {WORDS.paid} {formatWon(bought.paidWon)}
          </span>
        </span>
      )}
      <Keys {...props} />
    </FootPlayer>
  );
}
