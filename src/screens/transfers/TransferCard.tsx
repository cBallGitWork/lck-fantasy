import { firstClick, FootPlayer, formatWon, ArrowLink, orNone, ordinal, pct, perGame, pointsOf, pointsOrNone, QuietMark, ShortCard } from "../../parts";
import { cardGo } from "../../paths";
import { ROLE_NAME } from "../../rift";
import type { CardFacts, CardSeriesFacts } from "./card";
import type { ListPlayer } from "./plan";
import { among, ofGames, WORDS } from "./words";

/** The card's one key: `× Sell` one of yours, `+ Buy` one from the list, `Put back` the player just sold. */
export type CardKey = "sell" | "buy" | "putBack";

/** Each key's mark and its word. */
const KEYS = { sell: { mark: "cross", word: WORDS.sell }, buy: { mark: "plus", word: WORDS.buy }, putBack: { mark: "back", word: WORDS.putBack } } as const;

interface CardProps {
  player: ListPlayer;
  does: CardKey;
  onKey: () => void;
}

/** His one key, then the link to his full card: what the card ends with, and all a phone's foot row holds. */
function Keys({ player: p, does, onKey }: CardProps) {
  return (
    <>
      <button type="button" className="transfers__card-key" onClick={firstClick(onKey)}>
        <QuietMark mark={KEYS[does].mark} /> {KEYS[does].word}
      </button>
      <ArrowLink go={cardGo(p.id, p.role === "coach")}>{WORDS.fullCard}</ArrowLink>
    </>
  );
}

/**
 * The player's card under the squad (approved/transfers/, What binds 6), in the short card's parts: his shirt, team
 * bar, code and name, crest and role, his price and the amount of its last move; Season points and Owned, each with
 * its rank among his role; the six scoring figures two to a row, no rank and no Form; his last 3 series with his
 * points and his next 3 with their days; then his one key and Full card ›. `series` is his last 3 and
 * next 3 off the server. Not drawn on a phone.
 */
export function TransferCard({ facts, series, ...props }: CardProps & { facts?: CardFacts; series?: CardSeriesFacts }) {
  const p = props.player;
  const s = facts?.season;
  const move = facts?.priceMoveWon;
  const { last3, next3 } = series ?? facts ?? {};
  const rank = (place: number | null) => (place === null ? undefined : ordinal(place));
  return (
    <div className="transfers__card">
      <ShortCard
        team={p.team}
        name={p.name}
        role={ROLE_NAME[p.role]}
        price={formatWon(p.priceWon)}
        move={move ? { up: move > 0, amount: formatWon(Math.abs(move)) } : undefined}
        among={facts && among(facts.among, p.role)}
        rows={
          facts
            ? [
                { label: WORDS.seasonPoints, figure: pointsOrNone(p.stats?.points), rank: rank(facts.pointsRank) },
                { label: WORDS.owned, figure: orNone(p.stats?.ownedPct ?? null, pct), rank: rank(facts.ownedRank) },
              ]
            : []
        }
        pairs={
          s && [
            [
              { label: WORDS.killsPerGame, figure: perGame(s.kills, s.games) },
              { label: WORDS.goldLead, figure: String(s.goldLead), after: ofGames(s.games) },
            ],
            [
              { label: WORDS.deathsPerGame, figure: perGame(s.deaths, s.games) },
              { label: WORDS.soloKills, figure: String(s.soloKills) },
            ],
            [
              { label: WORDS.assistsPerGame, figure: perGame(s.assists, s.games) },
              { label: WORDS.firstBlood, figure: String(s.firstBlood) },
            ],
          ]
        }
        last={last3 && last3.length > 0 ? { label: WORDS.last3, series: last3.map((one) => ({ opponent: one.opponent, points: pointsOf(one.points) })) } : undefined}
        next={next3 && next3.length > 0 ? { label: WORDS.next3, series: next3 } : undefined}
      >
        <Keys {...props} />
      </ShortCard>
    </div>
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
