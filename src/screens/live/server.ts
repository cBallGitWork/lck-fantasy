// The manager's week as Live shows it (spec/12, Live): their points beside the series on the stage. Pure, so
// it is tested without a deployment.
import { kdaText } from "../../fixtures/games";
import { countdownOf, momentIn, weekLine } from "../../parts";
import { RIFT_SLOT_OF } from "../../rift";
import type { ShownPick, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import { captainTakes } from "../../../convex/squads/buffs";
import { scoredWeek, type MyPick, type MyWeek } from "../../server/myPoints";
import { splitName } from "../../server/week";
import { headFigures, type WeekFigures } from "../../server/weekFigures";
import { MS_PER_MINUTE } from "../../../shared/time";
import type { FinalBug, LiveBug, NextSeries, Panel, PanelPlayer, RestPlayer, WeekSeries } from "./types";

/** The series on the stage: the one being played, else the week's last. */
export const onStage = ({ series }: ShownWeek): ShownSeries | undefined => series.find((one) => one.live !== undefined) ?? series.at(-1);

/** The week on the stage: the manager's own, or the region's being played with none of theirs yet (#1059). */
type StageWeek = Pick<MyWeek, "split" | "gameweek">;

/** `Split 1 Week 3`. */
const stageOf = (week: StageWeek) => weekLine(splitName(week.split), week.gameweek);
const longDay = (at: number, zone: string) => momentIn(at, zone, { time: false, long: true });

const shortDay = (at: number, zone: string) => momentIn(at, zone, { time: false });

const bugOf = (series: ShownSeries, week: StageWeek) => ({ home: series.teams[0], away: series.teams[1], score: series.score, bestOf: series.bestOf, stage: stageOf(week) });
export const liveBug = (series: ShownSeries, game: number, week: StageWeek): LiveBug => ({ ...bugOf(series, week), game });
export const lastBug = (series: ShownSeries, week: StageWeek, zone: string): FinalBug => ({ ...bugOf(series, week), day: longDay(series.startedAt, zone), final: series.state === "final" });

/** The week's next series to count down to at `now`: one whose listing is over, its start gone, is skipped (#1217);
 *  one simply late stays, at 0 minutes, until it is live (#1302). */
export const nextToCome = ({ toCome }: Pick<ShownWeek, "toCome">, now: number): ToCome | undefined => toCome.find((one) => !one.over || one.startsAt > now);

/** The next series with the time left to it at `now`; `week` is unset for one in a later gameweek. */
export function nextSeries(one: ToCome, week: StageWeek | undefined, zone: string, now: number): NextSeries {
  return {
    home: one.teams[0],
    away: one.teams[1],
    day: longDay(one.startsAt, zone),
    stage: week && stageOf(week),
    bestOf: one.bestOf,
    local: momentIn(one.startsAt, zone, { day: false }),
    countdown: countdownOf(Math.max(0, Math.ceil((one.startsAt - now) / MS_PER_MINUTE))),
  };
}

/** Each of a team's series in the week, from its side, in the order they are played: its day in `zone`, the other team, and the result once it is played, so never a live series' running score (approved/live/, What binds 7). */
function weekSeriesOf(team: string, { series, toCome }: ShownWeek, zone: string): WeekSeries[] {
  const side = (teams: readonly string[]) => (teams[0] === team ? 0 : 1);
  return [
    ...series.filter(({ teams }) => teams.includes(team)).map(({ teams, startedAt, score, live }) => ({ day: shortDay(startedAt, zone), opponent: teams[1 - side(teams)]!, ...(live === undefined && { score: [score[side(teams)]!, score[1 - side(teams)]!] as const }) })),
    ...toCome.filter(({ teams }) => teams.includes(team)).map(({ teams, startsAt }) => ({ day: shortDay(startsAt, zone), opponent: teams[1 - side(teams)]! })),
  ];
}

/** The panel: the week's total, then who scores for the manager in the series on the stage, and the rest of them with their week's series, each day in `zone`. */
export function panelOf(week: MyWeek, games: ShownWeek, figures: WeekFigures | null, zone: string): Panel {
  const { total, starters, bench } = scoredWeek(week, games);
  const stage = onStage(games);
  const inSeries = (one: MyPick) => one.played.find(({ series }) => series === stage)?.pick;
  const by = captainTakes(week.buff, week.rules.captainMultiplier);
  const players: PanelPlayer[] = [];
  const rest: RestPlayer[] = [];
  for (const one of [...starters, ...bench.filter(({ counts }) => counts)]) {
    const base: RestPlayer = {
      id: one.id, name: one.name, team: one.pick.teamId, role: RIFT_SLOT_OF[one.pick.role], points: one.points,
      ...(one.captain && { mark: "C" as const, by: one.by ?? by }),
      ...(one.captain && one.before !== undefined && one.by !== undefined && { sum: { before: one.before, by: one.by } }),
    };
    const pick = inSeries(one);
    if (pick === undefined) rest.push({ ...base, series: weekSeriesOf(base.team, games, zone) });
    else players.push({ ...base, ...gamesOf(pick, stage!) });
  }
  return {
    week: { week: week.gameweek, total, ...headFigures(figures), notFinal: !games.final },
    series: stage && { home: stage.teams[0], away: stage.teams[1] },
    players,
    rest,
  };
}

/** A pick's games in the series, null for one he sat out, and the live one's K/D/A. */
function gamesOf({ games, coachResult }: ShownPick, { picks }: ShownSeries): Omit<PanelPlayer, keyof RestPlayer> {
  const count = Math.max(0, ...picks.flatMap((pick) => pick.games.map(({ game }) => game)));
  const live = games.find((game) => game.live);
  return {
    games: Array.from({ length: count }, (_, i) => games.find(({ game }) => game === i + 1)?.points ?? null),
    ...(live && { liveGame: true, kda: live.player && kdaText(live.player.kda) }),
    result: coachResult,
  };
}
