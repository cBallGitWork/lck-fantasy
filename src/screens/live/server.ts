// The manager's week as Live shows it (spec/12, Live): their points beside the series being played. Pure, so
// it is tested without a deployment.
import { kdaText } from "../../fixtures/games";
import { countdownOf, momentIn, weekLine, type SeriesRow } from "../../parts";
import { RIFT_SLOT_OF } from "../../rift";
import { SEASON_DATA } from "../../../shared/region";
import { clockOf, seriesRow, workedLines, type WorkedLine } from "../../server/games";
import type { ShownGame, ShownSeries, ShownWeek, ToCome } from "../../server/liveWeek";
import { captainTakes } from "../../../convex/squads/buffs";
import { scoredWeek, type MyPick, type MyWeek } from "../../server/myPoints";
import { splitName } from "../../server/week";
import { headFigures, type WeekFigures } from "../../server/weekFigures";
import { MS_PER_MINUTE } from "../../../shared/time";
import type { LiveBug, NextSeries, Panel, PanelPlayer, PlayedGame, PlayerSeries, PlayingGame } from "./types";

/** How many of the week's played series stand under Last series. */
const LAST_SHOWN = 2;

/** A series being played. */
type LiveSeries = ShownSeries & { live: NonNullable<ShownSeries["live"]> };

/** The series being played, if one is. */
export const playingSeries = ({ series }: ShownWeek): LiveSeries | undefined => series.find((one): one is LiveSeries => one.live !== undefined);

/** `Split 1 Week 3`: the manager's own week, or the region's being played with none of theirs yet (#1059). */
export const stageOf = (week: Pick<MyWeek, "split" | "gameweek">) => weekLine(splitName(week.split), week.gameweek);

/** The gameweek after `week`, with the split it is in: a split's last week is followed by the next split's first. */
export function weekAfter({ split, gameweek }: Pick<MyWeek, "split" | "gameweek">): Pick<MyWeek, "split" | "gameweek"> {
  const number = gameweek + 1;
  return { gameweek: number, split: SEASON_DATA.gameweeks.find((one) => one.number === number)?.split ?? split };
}

const dayOf = (at: number, zone: string) => momentIn(at, zone, { time: false });

/** The series' games that are over, in order: who won each, where it is known, and how long it took. */
function gamesPlayed({ picks }: ShownSeries): PlayedGame[] {
  const played = new Map<number, PlayedGame>();
  for (const { team, games } of picks) {
    for (const { game, live, won, lengthSeconds } of games) {
      if (live) continue;
      const winner = won ? team : played.get(game)?.winner;
      played.set(game, { game, clock: clockOf(lengthSeconds), ...(winner !== undefined && { winner }) });
    }
  }
  return [...played.values()].sort((a, b) => a.game - b.game);
}

/** The head's series; with the feed down its clock has stopped, so it has none. */
export function liveBug(series: LiveSeries, stage: string): LiveBug {
  const { game, down } = series.live;
  const now = series.picks.flatMap(({ games }) => games).find(({ live }) => live);
  return { home: series.teams[0], away: series.teams[1], score: series.score, bestOf: series.bestOf, stage, game, ...(now && !down && { clock: clockOf(now.lengthSeconds) }), played: gamesPlayed(series) };
}

/** The week's series last played, the latest first. */
export const lastSeries = ({ series }: ShownWeek, zone: string): SeriesRow[] => series.slice(-LAST_SHOWN).reverse().map((one) => seriesRow(one, zone));

/** The week's next series to count down to at `now`: one whose listing is over, its start gone, is skipped (#1217);
 *  one simply late stays, at 0 minutes, until it is live (#1302). */
export const nextToCome = ({ toCome }: Pick<ShownWeek, "toCome">, now: number): ToCome | undefined => toCome.find((one) => !one.over || one.startsAt > now);

/** The next series with the time left to it at `now`, and the others of its day, from `week`, the one it is in. */
export function nextSeries(one: ToCome, { toCome }: Pick<ShownWeek, "toCome">, week: number, zone: string, now: number): NextSeries {
  const day = dayOf(one.startsAt, zone);
  return {
    id: one.id,
    week,
    home: one.teams[0],
    away: one.teams[1],
    day,
    local: momentIn(one.startsAt, zone, { day: false }),
    bestOf: one.bestOf,
    countdown: countdownOf(Math.max(0, Math.ceil((one.startsAt - now) / MS_PER_MINUTE))),
    also: toCome.filter((other) => other.id !== one.id && !other.over && dayOf(other.startsAt, zone) === day).map((other) => seriesRow(other, zone)),
    today: dayOf(now, zone) === day,
  };
}

/** A player's games in a live series, in order: one he sat out, or with no reading, is null. */
function gamesIn({ picks }: ShownSeries, his: readonly ShownGame[]): PlayerSeries["games"] {
  const count = Math.max(0, ...picks.flatMap(({ games }) => games.map(({ game }) => game)));
  return Array.from({ length: count }, (_, i) => {
    const game = his.find((one) => one.game === i + 1);
    return { points: game?.points ?? null, counted: game?.counted ?? false };
  });
}

/** A player's series in the week, from his team's side, in the order they are played, each day in `zone`. */
function seriesOf({ pick, played }: MyPick, { series, toCome }: ShownWeek, zone: string): PlayerSeries[] {
  const team = pick.teamId;
  const side = (teams: readonly string[]) => (teams[0] === team ? 0 : 1);
  return [
    ...series.filter(({ teams }) => teams.includes(team)).map((one): PlayerSeries => {
      const his = played.find(({ series: other }) => other === one)?.pick;
      const ours = side(one.teams);
      const shown = { day: dayOf(one.startedAt, zone), opponent: one.teams[1 - ours]! };
      if (one.live) return { ...shown, games: his ? gamesIn(one, his.games) : [] };
      return { ...shown, score: [one.score[ours]!, one.score[1 - ours]!], points: his?.points };
    }),
    ...toCome.filter(({ teams }) => teams.includes(team)).map(({ teams, startsAt }): PlayerSeries => ({ day: dayOf(startsAt, zone), opponent: teams[1 - side(teams)]!, local: momentIn(startsAt, zone, { day: false }) })),
  ];
}

/** The line worth most of a game's points, gained before lost; none yet in a game with nothing scored. */
export const topLine = (lines: readonly WorkedLine[]): WorkedLine | undefined => [...lines].sort((a, b) => b.points - a.points)[0];

/** The game he is playing; none for a coach. */
function playingNow({ played }: MyPick): PlayingGame | undefined {
  const game = played.flatMap(({ pick }) => pick.games).find(({ live }) => live);
  if (!game?.player) return undefined;
  return { game: game.game, champion: game.player.champion, kda: kdaText(game.player.kda), line: topLine(workedLines(game)) };
}

/** The panel: the week's total, then who scores for the manager in a series being played, and the rest of them, each with his week's series. */
export function panelOf(week: MyWeek, games: ShownWeek, figures: WeekFigures | null, zone: string): Panel {
  const { total, starters, bench } = scoredWeek(week, games);
  const by = captainTakes(week.buff, week.rules.captainMultiplier);
  const players: PanelPlayer[] = [];
  const rest: PanelPlayer[] = [];
  for (const one of [...starters, ...bench.filter(({ counts }) => counts)]) {
    const playing = playingNow(one);
    const inLive = one.played.some(({ series }) => series.live !== undefined);
    (inLive ? players : rest).push({
      id: one.id, name: one.name, team: one.pick.teamId, role: RIFT_SLOT_OF[one.pick.role], points: one.points,
      ...(one.captain && { mark: "C" as const, by: one.by ?? by }),
      ...(one.captain && one.before !== undefined && one.by !== undefined && { sum: { before: one.before, by: one.by } }),
      series: seriesOf(one, games, zone),
      ...(playing && { playing }),
    });
  }
  return { week: { week: week.gameweek, total, ...headFigures(figures), notFinal: !games.final }, players, rest };
}
