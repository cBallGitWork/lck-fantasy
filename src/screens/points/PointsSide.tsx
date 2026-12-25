import { cx, type FactKind, FactMark, Hint, HINTS, ArrowLink, ListRow, Panel, pct, PlayerName, pointsOf, SeriesMirror, SeriesResult, type SeriesRow, weekSeries } from "../../parts";
import { PATHS } from "../../paths";
import "./PointsSide.css";
import type { PointsData, WeekPick } from "./types";
import { PICK_WORDS, WORDS } from "./words";

/** Your week's line and the shared mark it carries. */
const WEEK_FACT: Record<WeekPick["label"], FactKind> = { Star: "star", Flop: "flop", Killer: "killer" };

/**
 * Your week, the left column (approved/points/, What binds 8): Stars, the Flop and Killers, each group's word and
 * mark on its first row only, a rule between groups and none inside one; then the player as `T1 Faker`, his points
 * and his effective ownership under `Pts` and `Owned`; no dot.
 */
export function YourWeek({ picks }: { picks: WeekPick[] }) {
  return (
    <Panel title={WORDS.yourWeek} className="points__block">
      <div className="points__pick points__pick--heads points__small" aria-hidden="true">
        <span className="points__pick-points">{WORDS.pts}</span>
        <span className="points__pick-owned">{WORDS.owned}</span>
      </div>
      {picks.map((pick, i) => {
        const first = picks[i - 1]?.label !== pick.label;
        return (
          <div key={`${pick.label}-${pick.name}`} className={cx("points__pick", first && "points__pick--first")}>
            {first && (
              <span className="points__pick-fact">
                <FactMark quiet kind={WEEK_FACT[pick.label]} />
                {pick.label === "Killer" ? <Hint line={HINTS.killer}>{PICK_WORDS[pick.label]}</Hint> : PICK_WORDS[pick.label]}
              </span>
            )}
            <PlayerName team={pick.team} name={pick.name} className="points__pick-player" classes={{ name: "points__pick-name" }} />
            <b className="points__pick-points num">{pointsOf(pick.points)}</b>
            <span className="points__pick-owned num">{pct(pick.ownedPct)}</span>
          </div>
        );
      })}
    </Panel>
  );
}

/** The week's series, the middle column (What binds 9), titled with its week: by day, each mirrored about its result, live state or time. */
export function WeekSeries({ week, series }: { week: number; series: readonly SeriesRow[] }) {
  return (
    <Panel title={weekSeries(week)} className="points__block">
      <SeriesMirror tight series={series.map((s) => ({ id: s.id, day: s.day, local: s.local, home: s.home, away: s.away, ...(s.state !== "next" && s.score && { result: <SeriesResult s={s} /> }) }))} />
    </Panel>
  );
}

/** Leagues, the right column (What binds 10): each league with your rank as a plain number and its move on a chip; All leagues › in its head. Overall is in the page's head. */
export function Leagues({ leagues }: Pick<PointsData, "leagues">) {
  return (
    <Panel title={WORDS.leagues} go={<ArrowLink go={{ to: PATHS.leagues }}>{WORDS.allLeagues}</ArrowLink>} className="points__block">
      {leagues.map((l) => (
        <ListRow className="points__league" key={l.name} name={l.name} figure={<span className="num">{l.rank}</span>} move={l.move} />
      ))}
    </Panel>
  );
}
