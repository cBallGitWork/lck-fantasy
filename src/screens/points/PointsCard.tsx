import { Cake, CaptainState, Crest, cx, GoLink, ArrowLink, pointsOf, pointsOrNone, ShirtTile, TeamBar } from "../../parts";
import { cardGo } from "../../paths";
import { ROLE_NAME } from "../../rift";
import "./PointsCard.css";
import { Arrow, Series } from "./PointsSeries";
import type { PointsPlayer, PointsStarter } from "./types";
import { captainTimes, WORDS } from "./words";

/**
 * The tapped player's week (approved/points/, What binds 5 and 14), on the quiet tint straight under the lineup: his
 * shirt, team and name, the crest and role under it; for the Captain the C and `Captain`; Full card ›; at the right
 * his total, the Captain's with `22 × 1.5` before it and, past a rule, what Captains averaged. Then a series a
 * column. A bench player's points that don't count are quiet; one with no games says Didn't play. `phone` is the one
 * under his own row: the Captain's line, each series, then Full card as a row across the foot.
 */
export function PlayerWeek({ player, phone = false }: { player: PointsPlayer & Partial<Pick<PointsStarter, "plays" | "captain">>; phone?: boolean }) {
  const coach = player.role === "coach";
  const c = player.captain;
  const captain = player.mark === "C";
  const full = cardGo(player.cardId, coach, "points");
  const working = c && (
    <span className="points__sum-working num">
      <b>{pointsOf(c.before)}</b> {captainTimes(c.by)}
    </span>
  );
  const average = c && c.average !== null && (
    <span className="points__sum-average">
      <span>{WORDS.captainsAveraged}</span> <b className="num">{pointsOf(c.average)}</b>
    </span>
  );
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
          {captain && <CaptainState />}
          <ArrowLink go={full}>{WORDS.fullCard}</ArrowLink>
          <div className="points__sum">
            {working}
            {player.satOut && <span className="points__sum-note">{WORDS.didntPlay}</span>}
            <b className={cx("points__sum-total num", !player.counts && "points__off")}>{pointsOrNone(player.points)}</b>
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
