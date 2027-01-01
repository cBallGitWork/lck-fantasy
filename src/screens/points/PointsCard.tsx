import { Cake, CaptainState, Crest, cx, GoLink, ArrowLink, pointsOf, pointsOrNone, ShirtTile, TeamBar, usePhone } from "../../parts";
import { cardGo, type Go } from "../../paths";
import { ROLE_NAME } from "../../rift";
import "./PointsCard.css";
import { Arrow, Series, SeriesBlock } from "./PointsSeries";
import type { PointsPlayer, PointsStarter } from "./types";
import { captainTimes, WORDS } from "./words";

/** A starter or a bench player whose week shows. */
export type ShownPlayer = PointsPlayer & Partial<Pick<PointsStarter, "plays" | "captain">>;

/** Who he is, at the head of his week: his shirt, team and name, the crest and role under it. */
function CardWho({ player }: { player: ShownPlayer }) {
  return (
    <>
      <ShirtTile team={player.team} size="head" />
      <div className="points__card-who">
        <h2 className="points__card-name">
          <TeamBar team={player.team} wide />
          <span className="points__card-team">{player.team}</span> <span className="points__card-handle">{player.name}</span>
          <Cake id={player.cardId} name={player.name} />
        </h2>
        <p className="points__card-role">
          <Crest team={player.team} size="crestCell" /> {ROLE_NAME[player.plays ?? player.role]}
        </p>
      </div>
    </>
  );
}

/** The Captain's working, by his state: `17 × 1.5 = 25`. */
const Working = ({ player: { captain, points } }: { player: ShownPlayer }) =>
  captain && points !== undefined && (
    <span className="points__sum-working num">
      <b>{pointsOf(captain.before)}</b> {captainTimes(captain.by, points)}
    </span>
  );

/** His total, after `Didn't play` where he had no game. */
const CardTotal = ({ player }: { player: ShownPlayer }) => (
  <>
    {player.satOut && <span className="points__sum-note">{WORDS.didntPlay}</span>}
    <b className={cx("points__sum-total display-face num", !player.counts && "points__off")}>{pointsOrNone(player.points)}</b>
  </>
);

/** Full card as the row across a week's foot, on a phone. */
const CardFoot = ({ go }: { go: Go }) => (
  <GoLink go={go} className="points__card-foot">
    {WORDS.fullCard}
    <Arrow />
  </GoLink>
);

/** The Captain's state and his working, on one line. */
const CaptainLine = ({ player }: { player: ShownPlayer }) => (
  <>
    <CaptainState rule />
    <Working player={player} />
  </>
);

/**
 * The tapped player's week at the page's side, in both views (approved/points/, What binds 5, 27 and 28): who he is and his
 * total; a line with the Captain's state and working and Full card; then a series a block. A bench player's points
 * that don't count are quiet; one with no games says Didn't play. On a phone it is Rift view's, straight under the
 * Rift, with Full card a row across its foot (What binds 22).
 */
export function PlayerWeek({ player }: { player: ShownPlayer }) {
  const phone = usePhone();
  const coach = player.role === "coach";
  const captain = player.mark === "C";
  const full = cardGo(player.cardId, coach, "points");
  return (
    <section className={cx("points__card points__card--side", !player.counts && "points__card--off")} aria-label={`${player.team} ${player.name}`}>
      <header className="band band--card points__card-head">
        <CardWho player={player} />
        <div className="points__sum">
          <CardTotal player={player} />
        </div>
      </header>
      {(captain || !phone) && (
        <div className="points__card-line">
          {captain && <CaptainLine player={player} />}
          {!phone && (
            <span className="points__card-go">
              <ArrowLink go={full}>{WORDS.fullCard}</ArrowLink>
            </span>
          )}
        </div>
      )}
      {player.series.map((s) => (
        <SeriesBlock key={s.id} s={s} coach={coach} />
      ))}
      {phone && <CardFoot go={full} />}
    </section>
  );
}

/** His week under his own row, on a phone in List view (What binds 14): the Captain's line, each series, Full card. */
export function RowWeek({ player }: { player: ShownPlayer }) {
  const coach = player.role === "coach";
  return (
    <section className="points__card points__card--row" aria-label={`${player.team} ${player.name}`}>
      {player.mark === "C" && (
        <p className="points__card-line">
          <CaptainLine player={player} />
        </p>
      )}
      {player.series.map((s) => (
        <Series key={s.id} s={s} coach={coach} counts={player.counts} />
      ))}
      <CardFoot go={cardGo(player.cardId, coach, "points")} />
    </section>
  );
}
