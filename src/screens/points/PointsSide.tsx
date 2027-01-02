import { type FactKind, FactMark, FoldPanel, GoLink, Hint, HINTS, ArrowLink, ListRow, LiveMark, OverallLine, Panel, pct, PlayerName, pointsOf, score, SeriesMirror, SeriesResult, type SeriesRow, Strip, tierName, weekSeries } from "../../parts";
import { helpGo, leagueGo, PATHS, RANKS_RULE } from "../../paths";
import "./PointsSide.css";
import type { PointsData, WeekPick } from "./types";
import { approx, gapWords, PICK_WORDS, WORDS } from "./words";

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
 * Your week (approved/points/, What binds 8): Stars, the Flop and Killers side by side, each group's mark and word on a
 * strip over its rows with `Pts` and `Owned`; then the player as `T1 Faker`, his points and his effective ownership;
 * no dot. On a phone it arrives shut (What binds 15).
 */
export function YourWeek({ picks }: { picks: WeekPick[] }) {
  return (
    <FoldPanel title={WORDS.yourWeek} className="points__block points__your-week">
      <div className="points__groups">
        {groupsOf(picks).map((group) => {
          const { label } = group[0]!;
          return (
            <div key={label} className="points__picks">
              <Strip className="points__pick-strip">
                <span className="points__pick-fact">
                  <FactMark quiet kind={WEEK_FACT[label]} />
                  {label === "Killer" ? <Hint line={HINTS.killer}>{PICK_WORDS[label]}</Hint> : PICK_WORDS[label]}
                </span>
                <span className="points__pick-points points__small" aria-hidden="true">
                  {WORDS.pts}
                </span>
                <span className="points__pick-owned points__small" aria-hidden="true">
                  {WORDS.owned}
                </span>
              </Strip>
              {group.map((pick) => (
                <div key={pick.name} className="points__pick">
                  <PlayerName team={pick.team} id={pick.id} name={pick.name} go={pick.go} className="points__pick-player" classes={{ name: "points__pick-name" }} />
                  <b className="points__pick-points num">{pointsOf(pick.points)}</b>
                  <span className="points__pick-owned num">{pct(pick.ownedPct)}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </FoldPanel>
  );
}

/** What stands between a series' two sides: its score, the live mark under it while it is played (What binds 26). */
function resultOf(s: SeriesRow) {
  if (s.state === "next" || !s.score) return {};
  if (s.state === "live") return { result: <>{score(s.score)} <LiveMark /></> };
  const [home, away] = s.score;
  return { result: <SeriesResult s={s} />, lost: home < away ? ("home" as const) : ("away" as const) };
}

/** The week's series, under the lineup (What binds 9), titled with its week: a column a day, each series mirrored about its result, live state or time. On a phone it arrives shut (What binds 15). */
export function WeekSeries({ week, series }: { week: number; series: readonly SeriesRow[] }) {
  return (
    <FoldPanel title={weekSeries(week)} className="points__block points__series-panel">
      <SeriesMirror columns results series={series.map((s) => ({ id: s.id, day: s.day, local: s.local, home: s.home, away: s.away, ...resultOf(s) }))} />
    </FoldPanel>
  );
}

/** Both tier gaps under Overall (What binds 10): `≈6 pts to Diamond IV`, `≈5 pts clear of Emerald II`, the number alone bold. On the same points the tier above is a point away, and the one below `Just clear of`. */
function TierGapsLine({ tierGaps }: Pick<PointsData, "tierGaps">) {
  const gaps = [tierGaps.promote && { ...tierGaps.promote, points: Math.max(tierGaps.promote.points, 1), side: "to" as const }, tierGaps.demote && { ...tierGaps.demote, side: "clear" as const }].filter((gap) => gap !== null);
  if (gaps.length === 0) return null;
  return (
    <p className="points__gaps">
      {gaps.map((gap) => (
        <span key={gap.side} className="points__gap">
          {gap.points === 0 ? (
            WORDS.justClear
          ) : (
            <>
              <b className="num">{approx(gap.points)}</b> {gapWords(gap.side, gap.points)}
            </>
          )}{" "}
          <GoLink go={helpGo(RANKS_RULE)} className="hover-line hit-target">{tierName(gap.tier)}</GoLink>
        </span>
      ))}
    </p>
  );
}

/** Leagues, under the tapped player's week (What binds 10): Overall and both tier gaps, then each league with your rank (`3rd`) and its move on a chip; All leagues › in its head. On an `earlier` week it is headed `Leagues now`, as the ranks are today's. */
export function Leagues({ overall, overallSplit, tierGaps, leagues, earlier }: Pick<PointsData, "overall" | "overallSplit" | "tierGaps" | "leagues"> & { earlier: boolean }) {
  return (
    <Panel band title={earlier ? WORDS.leaguesNow : WORDS.leagues} go={<ArrowLink go={{ to: PATHS.leagues }}>{WORDS.allLeagues}</ArrowLink>} className="points__block points__leagues">
      {overall && (
        <div className="points__standing">
          <OverallLine compact standing={overall} split={overallSplit} />
          <TierGapsLine tierGaps={tierGaps} />
        </div>
      )}
      {leagues.map((l) => (
        <ListRow className="points__league" key={l.id} name={l.name} go={leagueGo(l.id)} figure={<span className="num">{l.rank}</span>} move={l.move} />
      ))}
    </Panel>
  );
}
