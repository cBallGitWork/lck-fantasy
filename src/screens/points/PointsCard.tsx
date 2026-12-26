import { Cake, CaptainState, Crest, cx, GoLink, LinkGo, pointsOf, pointsOrNone, ShirtTile, TeamBar } from "../../parts";
import { cardGo } from "../../paths";
import { ROLE_NAME } from "../../rift";
import "./PointsCard.css";
import { Arrow, Series } from "./PointsSeries";
import type { PointsPlayer, PointsStarter } from "./types";
import { captainTimes, WORDS } from "./words";

/** A starter or a bench player whose week shows. */
export type ShownPlayer = PointsPlayer & Partial<Pick<PointsStarter, "plays" | "captain">>;

/** Who he is, at the head of his week: his shirt, team and name, the crest and role under it. */
export function CardWho({ player }: { player: ShownPlayer }) {
  return (
    <>
      <ShirtTile team={player.team} size="head" />
      <div className="points__card-who">
        <h2 className="points__card-name">
          <TeamBar team={player.team} wide />
          <span className="points__card-team">{player.team}</span> <span className="points__card-handle">{player.name}</span>
          <Cake name={player.name} />
        </h2>
        <p className="points__card-role">
          <Crest team={player.team} size="crestCell" /> {ROLE_NAME[player.plays ?? player.role]}
        </p>
      </div>
    </>
  );
}

/** The Captain's working before his total: `22 × 1.5`. */
export const Working = ({ captain }: { captain: ShownPlayer["captain"] }) =>
  captain && (
    <span className="points__sum-working num">
      <b>{pointsOf(captain.before)}</b> {captainTimes(captain.by)}
    </span>
  );

/** What Captains averaged; none before anyone has scored. */
export const CaptainsAverage = ({ captain }: { captain: ShownPlayer["captain"] }) =>
  captain && captain.average !== null ? (
    <span className="points__sum-average">
      <span>{WORDS.captainsAveraged}</span> <b className="num">{pointsOf(captain.average)}</b>
    </span>
  ) : null;

/** His total, after `Didn't play` where he had no game. */
export const CardTotal = ({ player }: { player: ShownPlayer }) => (
  <>
    {player.satOut && <span className="points__sum-note">{WORDS.didntPlay}</span>}
    <b className={cx("points__sum-total num", !player.counts && "points__off")}>{pointsOrNone(player.points)}</b>
  </>
);

/**
 * The tapped player's week in Slots view (approved/points/, What binds 5 and 14), on the quiet tint straight under the lineup: his
 * shirt, team and name, the crest and role under it; for the Captain the C and `Captain`; Full card ›; at the right
 * his total, the Captain's with `22 × 1.5` before it and, past a rule, what Captains averaged. Then a series a
 * column. A bench player's points that don't count are quiet; one with no games says Didn't play. `phone` is the one
 * under his own row: the Captain's line, each series, then Full card as a row across the foot.
 */
export function PlayerWeek({ player, phone = false }: { player: ShownPlayer; phone?: boolean }) {
  const coach = player.role === "coach";
  const captain = player.mark === "C";
  const full = cardGo(player.cardId, coach, "points");
  const working = <Working captain={player.captain} />;
  const average = <CaptainsAverage captain={player.captain} />;
  return (
    <section className={cx("points__card", phone ? "points__card--phone" : "points__card--desk")} aria-label={`${player.team} ${player.name}`}>
      {phone ? (
        captain && (
          <p className="points__card-captain">
            <CaptainState />
            {working}
            {average}
          </p>
        )
      ) : (
        <header className="points__card-head">
          <CardWho player={player} />
          {captain && <CaptainState />}
          <LinkGo go={full}>{WORDS.fullCard}</LinkGo>
          <div className="points__sum">
            {working}
            <CardTotal player={player} />
            {average}
          </div>
        </header>
      )}
      {player.series.length > 0 && (
        <div className="points__card-series">
          {player.series.map((s) => (
            <Series key={s.id} s={s} coach={coach} counts={player.counts} />
          ))}
        </div>
      )}
      {phone && (
        <GoLink go={full} className="points__card-foot">
          {WORDS.fullCard}
          <Arrow />
        </GoLink>
      )}
    </section>
  );
}
