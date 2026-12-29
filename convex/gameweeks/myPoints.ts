// What Points and Live read (spec/12, Points; #515), in two queries. `playedGames` is a gameweek's played
// series with every pick's points: the same for every manager, so Convex keeps one answer for all of them,
// as each game carries its whole Leaguepedia page (about 130 KB). `myWeekPoints` is the manager's own squad,
// Captains, buff and hits. The page scores one by the other with the game's own code (weekPoints.ts).
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { scoreCoachGame, scorePlayerGame, type CoachLine, type PlayerLine } from "../scoring/game";
import { bestGames, coachResultPoints } from "../scoring/series";
import { entryOf, requireSignedIn } from "../signIn/store";
import { allPicks, coachKey, onRoster, pickKey, type PlayerRole, type Squad } from "../squads/squad";
import { requireWiped } from "../squads/storedWeek";
import type { StoredPickSeries } from "../stats/storedSeries";
import { settledGameweeksOf, withSettings } from "../world/gameweekSettings";
import { findSeason, marketAt, pickName, seasonArgs } from "../world/season";
import { isFinalSeries, isSeriesOver } from "../world/series";
import { teamCodesOf } from "../world/teams";
import { deadlinePassed, gameweeksOf } from "./gameweek";
import { entryWeek, seriesInGameweek } from "./pointsStore";
import { pickSeriesPoints, scoringRulesOf, type ManagerWeek, type ScoringRules } from "./weekPoints";

/** A game a pick played: its points, whether it is one of the series' best that count, and the lines that gave points. */
export interface PlayedGame {
  /** Oracle's Elixir's id for it, which a sim replay's reading goes by. */
  id: string;
  game: number;
  won: boolean;
  points: number;
  counted: boolean;
  /** A solo kill or a steal is in once for each, once the series is final. */
  lines: (PlayerLine | CoachLine)[];
  lengthSeconds: number;
  /** The role a player played in it, his champion, his kills, deaths and assists, and his biggest multikill; a coach has none. */
  player?: { role: PlayerRole; champion: string; kda: [number, number, number]; multikill: number };
}

/** A pick's part in a series: his team in it, his points, and a coach's for the series won or lost, which `points` holds: none while it is level or isn't over. */
export interface PlayedPick {
  key: string;
  team: string;
  points: number;
  coachResult?: number;
  games: PlayedGame[];
}

/** A series played in the gameweek, its two teams by code and the games each won. */
export interface PlayedWeekSeries {
  id: Id<"series">;
  startedAt: number;
  endedAt: number;
  teams: [string, string];
  score: [number, number];
  /** It is final, or its week is: until then its points are provisional (spec/11, Final). */
  final: boolean;
  picks: PlayedPick[];
}

/** A pick's games as they score before the series is final: a player's solo kills and steals wait for it (spec/11, Live). */
const heldUntilFinal = (one: StoredPickSeries): StoredPickSeries => ("wonSeries" in one ? one : { games: one.games.map((game) => ({ ...game, soloKills: 0, steals: 0 })) });

/** A coach's series has no win or loss while it isn't over (`isSeriesOver`): stored 1-0 part-way through a best of 3, neither has happened (spec/05). */
const resultOnceOver = (one: StoredPickSeries, over: boolean): StoredPickSeries => ("wonSeries" in one && !over ? { ...one, wonSeries: null } : one);

function playedPick(key: string, stored: StoredPickSeries, { final, over }: { final: boolean; over: boolean }, rules: ScoringRules): Omit<PlayedPick, "team"> {
  const one = resultOnceOver(final ? stored : heldUntilFinal(stored), over);
  const { games: gamePoints, points } = pickSeriesPoints(one, rules);
  const best = bestGames(gamePoints, rules.series);
  const base = (game: StoredPickSeries["games"][number], index: number) => ({ id: game.oeId, game: game.gameNumber, won: game.won, points: gamePoints[index]!, counted: best.has(index), lengthSeconds: game.lengthSeconds });
  if ("wonSeries" in one) {
    return {
      key,
      points,
      ...(one.wonSeries !== null && { coachResult: coachResultPoints(one.wonSeries, rules.series) }),
      games: one.games.map((game, index) => ({ ...base(game, index), lines: scoredLines(scoreCoachGame(game, rules.coach)) })),
    };
  }
  return {
    key,
    points,
    games: one.games.map((game, index) => ({
      ...base(game, index),
      lines: scoredLines(scorePlayerGame(game, rules.player)).flatMap((line) => Array<PlayerLine>(line === "soloKill" ? game.soloKills : line === "steal" ? game.steals : 1).fill(line)),
      player: { role: game.role, champion: game.champion, kda: [game.kills, game.deaths, game.assists], multikill: game.biggestMultikill },
    })),
  };
}

/** The lines that gave points, or took them, in the scoring table's order. */
export const scoredLines = <Line extends string>(lines: Record<Line, number>) => (Object.keys(lines) as Line[]).filter((line) => lines[line] !== 0);

/** A coach's team in a series with no game to name it: a forfeit's, where only the two coaches score. */
function forfeited(key: string, teams: readonly string[]): string {
  const team = teams.find((code) => coachKey(code) === key);
  if (team === undefined) throw new Error(`${key} scored in a series with no game of theirs.`);
  return team;
}

/** A gameweek's series played so far, in order of start, with each pick's points in them; null for a
 *  gameweek that isn't the season's or whose deadline is still to come. */
export const playedGames = query({
  args: { ...seasonArgs, gameweek: v.number() },
  handler: async (ctx, { competition: name, year, gameweek }): Promise<{ final: boolean; series: PlayedWeekSeries[] } | null> => {
    const found = await findSeason(ctx, name, year);
    if (found === null) return null;
    const { season, competition } = found;
    const gameweeks = await gameweeksOf(ctx, season._id);
    const row = gameweeks.find((one) => one.number === gameweek);
    const at = await now(ctx);
    if (row === undefined || !deadlinePassed(row.deadline, at)) return null;
    const rules = scoringRulesOf((await withSettings(ctx, season, row)).runsUnder.settings);
    const codes = await teamCodesOf(ctx, competition.name);
    const final = row.state === "final";
    const played = await seriesInGameweek(ctx, row, gameweeks.find((one) => one.number === gameweek + 1) ?? null, codes);
    const series = played.map(({ id, row: stored, startedAt, listed, picks }): PlayedWeekSeries => {
      const teams = stored.teams.map((team) => codes.get(team)!) as [string, string];
      const result = { ...stored, listed };
      const seriesFinal = final || isFinalSeries(result, season.settings.settled, at);
      return {
        id,
        startedAt,
        endedAt: stored.endedAt,
        teams,
        score: stored.score as [number, number],
        final: seriesFinal,
        picks: [...picks].map(([key, one]) => ({ ...playedPick(key, one, { final: seriesFinal, over: final || isSeriesOver(result) }, rules), team: one.games[0]?.team ?? forfeited(key, teams) })),
      };
    });
    return { final, series: series.sort((a, b) => a.startedAt - b.startedAt) };
  },
});

/** A manager's week as Points scores it: the squad, Captains, buff and hits as they stood at the deadline. */
export type MyWeek = Omit<ManagerWeek, "manager"> & {
  split: number;
  /** Each pick's name as screens show it, by `pickKey`. */
  names: { key: string; name: string }[];
  rules: Pick<ScoringRules, "captainMultiplier" | "hitPoints"> & Pick<ScoringRules["series"], "bestGames">;
};

/** A week with no team saved for its split: nobody in it, so it scores zero (spec/03, Between the splits). No player's id is empty, so nobody wears its armband. */
const MISSED = { squad: { starters: [], bench: [] }, armband: { captain: "" }, buff: null, hits: 0 } satisfies Partial<MyWeek>;

/** An entry's weeks there are to show, null before its first deadline, and one of them: `gameweek`'s, or the latest whose
 *  deadline has passed; null for any other, one still to come included, so nobody's team shows before its deadline. */
export async function entryPoints(ctx: QueryCtx, { season, competition }: { season: Doc<"seasons">; competition: Doc<"competitions"> }, entry: Doc<"entries">, gameweek: number | undefined): Promise<{ weeks: { first: number; latest: number } | null; week: MyWeek | null }> {
  const at = await now(ctx);
  const gameweeks = await settledGameweeksOf(ctx, season);
  const passed = gameweeks.filter((one) => one.number >= entry.firstGameweek && deadlinePassed(one.deadline, at));
  const latest = passed.at(-1);
  if (latest === undefined) return { weeks: null, week: null };
  const weeks = { first: entry.firstGameweek, latest: latest.number };
  const row = gameweek === undefined ? latest : passed.find((one) => one.number === gameweek);
  if (row === undefined) return { weeks, week: null };
  const { settings } = row.runsUnder;
  const scoring = await entryWeek(ctx, gameweeks, entry, row.number, settings.buffs, competition.timeZone);
  if (scoring === null) requireWiped(entry, gameweeks, row.number);
  const { squad: saved, armband, buff, hits } = scoring?.week ?? MISSED;
  // Saved before a player moved team and not since, it still names his old one.
  const squad = onRoster(saved, (await marketAt(ctx, season._id, row.number)).roster);
  const { captainMultiplier, hitPoints, series } = scoringRulesOf(settings);
  const names = await namesOf(ctx, { competition: competition.name, year: season.year }, squad);
  return { weeks, week: { gameweek: row.number, split: row.split, squad, armband, buff, hits, names, rules: { captainMultiplier, hitPoints, bestGames: series.bestGames } } };
}

/** The gameweek the region is playing, whoever has a team in it: the latest whose deadline has passed, else the season's
 *  first, still to start. Live and Home read its series for a manager with no week of their own yet (#1059). */
export interface PlayingWeek {
  gameweek: number;
  split: number;
  rules: Pick<ScoringRules["series"], "bestGames">;
}

async function playingWeek(ctx: QueryCtx, season: Doc<"seasons">, at: number): Promise<PlayingWeek | null> {
  const gameweeks = await gameweeksOf(ctx, season._id);
  const row = gameweeks.filter((one) => deadlinePassed(one.deadline, at)).at(-1) ?? gameweeks[0];
  if (row === undefined) return null;
  const { bestGames } = scoringRulesOf((await withSettings(ctx, season, row)).runsUnder.settings).series;
  return { gameweek: row.number, split: row.split, rules: { bestGames } };
}

/** The signed-in manager's week: `gameweek`'s, or the latest whose deadline has passed. `first` and `latest` are
 *  the weeks there are to show, null before the team's first deadline; `week` is null for any other, and has nobody
 *  in it with no team saved for its split (spec/03). `playing` is the region's week being played, read only when `week` is null, and null with no gameweeks.
 *  Null with no team this season. `simNow` is the sim's clock, null on the real site, for a page to count down by. */
export const myWeekPoints = query({
  args: { ...seasonArgs, gameweek: v.optional(v.number()) },
  handler: async (ctx, { competition: name, year, gameweek }): Promise<{ teamName: string; simNow: number | null; weeks: { first: number; latest: number } | null; week: MyWeek | null; playing: PlayingWeek | null } | null> => {
    const account = await requireSignedIn(ctx);
    const found = await findSeason(ctx, name, year);
    const entry = found && (await entryOf(ctx, account, found.season._id));
    if (found === null || entry === null) return null;
    const at = await now(ctx);
    const points = await entryPoints(ctx, found, entry, gameweek);
    return { teamName: entry.teamName, simNow: isSim() ? at : null, ...points, playing: points.week === null ? await playingWeek(ctx, found.season, at) : null };
  },
});

const namesOf = (ctx: QueryCtx, season: { competition: string; year: number }, squad: Squad) =>
  Promise.all(allPicks(squad).map(async (pick) => ({ key: pickKey(pick), name: await pickName(ctx, season, pick) })));
