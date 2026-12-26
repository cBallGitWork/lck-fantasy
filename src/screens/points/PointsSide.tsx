import { type FactKind, FactMark, FoldPanel, Hint, HINTS, LinkGo, ListRow, LiveMark, Panel, pct, PlayerName, pointsOf, score, SeriesMirror, SeriesResult, type SeriesRow, Strip, weekSeries } from "../../parts";
import { PATHS } from "../../paths";
import "./PointsSide.css";
import type { PointsData, WeekPick } from "./types";
import { PICK_WORDS, WORDS } from "./words";

/** Your week's line and the shared mark it carries. */
const WEEK_FACT: Record<WeekPick["label"], FactKind> = { Star: "star", Flop: "flop", Killer: "killer" };

/** Your week's groups in the order they come: the Stars, the Flop, the Killers. */
function groupsOf(picks: readonly WeekPick[]): WeekPick[][] {
  const groups: WeekPick[][] = [];
  for (const pick of picks) {
    const last = groups.at(-1);
    if (last?.[0]?.label === pick.label) last.push(pick);
    else groups.push([pick]);
  }
  return groups;
}

/**
 * Your week, the left column (approved/points/, What binds 8): Stars, the Flop and Killers, each group's mark and word
 * on a strip over its rows, `Pts` and `Owned` said once, on the first; then the player as `T1 Faker`, his points and
 * his effective ownership; no dot.
 */
export function YourWeek({ picks }: { picks: WeekPick[] }) {
  return (
    <Panel band title={WORDS.yourWeek} className="points__block">
      {groupsOf(picks).map((group, i) => {
        const { label } = group[0]!;
        return (
          <div key={label} className="points__picks">
            <Strip className="points__pick-strip">
              <span className="points__pick-fact">
                <FactMark quiet kind={WEEK_FACT[label]} />
                {label === "Killer" ? <Hint line={HINTS.killer}>{PICK_WORDS[label]}</Hint> : PICK_WORDS[label]}
              </span>
              {i === 0 && (
                <>
                  <span className="points__pick-points points__small" aria-hidden="true">
                    {WORDS.pts}
                  </span>
                  <span className="points__pick-owned points__small" aria-hidden="true">
                    {WORDS.owned}
                  </span>
                </>
              )}
            </Strip>
            {group.map((pick) => (
              <div key={pick.name} className="points__pick">
                <PlayerName team={pick.team} name={pick.name} className="points__pick-player" classes={{ name: "points__pick-name" }} />
                <b className="points__pick-points num">{pointsOf(pick.points)}</b>
                <span className="points__pick-owned num">{pct(pick.ownedPct)}</span>
              </div>
            ))}
          </div>
        );
      })}
    </Panel>
  );
}

/** What stands between a series' two sides: its score, the live mark under it while it is played (What binds 26). */
function resultOf(s: SeriesRow) {
  if (s.state === "next" || !s.score) return {};
  if (s.state === "live") return { result: <>{score(s.score)} <LiveMark /></> };
  const [home, away] = s.score;
  return { result: <SeriesResult s={s} />, lost: home < away ? ("home" as const) : ("away" as const) };
}

/** The week's series, the middle column (What binds 9), titled with its week: a strip a day, each series mirrored about its result, live state or time. On a phone it arrives shut (What binds 15). */
export function WeekSeries({ week, series }: { week: number; series: readonly SeriesRow[] }) {
  return (
    <FoldPanel title={weekSeries(week)} className="points__block">
      <SeriesMirror tight series={series.map((s) => ({ id: s.id, day: s.day, local: s.local, home: s.home, away: s.away, ...resultOf(s) }))} />
    </FoldPanel>
  );
}

/** Leagues, the right column (What binds 10): each league with your rank as a plain number and its move on a chip; All leagues › in its head. Overall is in the page's head. */
export function Leagues({ leagues }: Pick<PointsData, "leagues">) {
  return (
    <Panel band title={WORDS.leagues} go={<LinkGo go={{ to: PATHS.leagues }}>{WORDS.allLeagues}</LinkGo>} className="points__block">
      {leagues.map((l) => (
        <ListRow className="points__league" key={l.name} name={l.name} figure={<span className="num">{l.rank}</span>} move={l.move} />
      ))}
    </Panel>
  );
}
