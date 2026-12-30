// The receiver's last final gameweek as the cheer lines read it (spec/14, Lines), from what the week's finish stored:
// their points, every pick's points and counts, and how they moved. No game is read.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { entryGameweekOf } from "../gameweeks/entryGameweeks";
import { lastFinal } from "../gameweeks/gameweek";
import { entryWeek } from "../gameweeks/pointsStore";
import { figuresOf } from "../gameweeks/weekFigures";
import { scoringRulesOf, weekLineup } from "../gameweeks/weekPoints";
import { builtTable, keptRow, membershipsOf } from "../leagues/rows";
import { SEASON_TAB } from "../leagues/tabs";
import { captainsOf, lineupPoints, multiplied } from "../squads/carry";
import { allPicks, pickKey, playerKey, type Pick } from "../squads/squad";
import { transfersIn } from "../squads/storedWeek";
import { settledGameweeksOf, type SettledGameweek } from "../world/gameweekSettings";
import { pickName } from "../world/season";
import { marketAt } from "../world/markets";
import { sum } from "../../shared/sum";
import type { LineSettings, LeagueStanding, Receiver, ReceiverWeek } from "./fit";

/** A season with its competition, as `findSeason` gives them. */
export interface FoundSeason {
  competition: Doc<"competitions">;
  season: Doc<"seasons">;
}

/** The most private leagues two managers share that are read for a top or bottom place, so a pair in many costs no
 *  more than a pair in a few. */
const LEAGUES_READ = 5;

/** The lines' numbers, from the season's settings; null on a season stored before it held them. */
export function lineSettingsOf({ settings }: Doc<"seasons">): LineSettings | null {
  const { cheerLines, bigCaptainPoints } = settings;
  return cheerLines === undefined || bigCaptainPoints === undefined ? null : { blankPoints: cheerLines.blankPoints, flopPoints: cheerLines.flopPoints, bigCaptainPoints };
}

/** `entry` as a line reads them, sent one by `sender`. No week, so only any-week lines, before their first is final, in one
 *  they had no team for, and in one whose figures aren't stored. */
export async function receiverOf(ctx: QueryCtx, found: FoundSeason, sender: Doc<"entries">, entry: Doc<"entries">): Promise<Receiver> {
  const gameweeks = await settledGameweeksOf(ctx, found.season);
  const last = lastFinal(gameweeks);
  const week = last === undefined ? null : await weekOf(ctx, found, gameweeks, entry, last);
  const leagues = week === null ? { topOf: [], bottomOf: [] } : await sharedPlaces(ctx, sender, entry, last!.number);
  return { team: entry.teamName, currency: found.competition.currency, week, leagues };
}

async function weekOf(ctx: QueryCtx, { season, competition }: FoundSeason, gameweeks: readonly SettledGameweek[], entry: Doc<"entries">, { number: gameweek, runsUnder }: SettledGameweek): Promise<ReceiverWeek | null> {
  if (entry.firstGameweek > gameweek) return null;
  const { settings } = runsUnder;
  const scoring = await entryWeek(ctx, gameweeks, entry, gameweek, settings.buffs, competition.timeZone);
  const stored = await entryGameweekOf(ctx, entry._id, gameweek);
  const figures = await figuresOf(ctx, { season: season._id, gameweek });
  const counts = await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season._id).eq("gameweek", gameweek)).unique();
  if (scoring === null || stored === null || figures === null || counts === null) return null;

  // A week stored before it kept these reads as no week: a made-up 0 would fit lines it shouldn't.
  const { band, rankMove } = stored;
  const { average } = figures;
  if (band === undefined || rankMove === undefined || average === null) {
    console.warn(`Gameweek ${gameweek}: no kept move, band or Average for a manager, so only any-week cheer lines fit.`);
    return null;
  }

  const { week } = scoring;
  const rules = scoringRulesOf(settings);
  const played = new Set(counts.picks.filter((one) => one.games > 0).map((one) => one.key));
  const pointsOf = new Map(figures.picks.map((one) => [one.key, one.points]));
  const { lineup, multipliers } = weekLineup(week, played, rules, true);
  const scored = lineupPoints(lineup, pointsOf, multipliers).filter((one) => one.slot !== "bench");
  const { prices } = await marketAt(ctx, season._id, gameweek);
  const name = (pick: Pick) => pickName(ctx, { competition: competition.name, year: season.year }, pick);
  const priceOf = (pick: Pick) => {
    const price = prices.get(pickKey(pick));
    if (price === undefined) console.error(`Gameweek ${gameweek}: no price for ${pickKey(pick)}, so no line reads him as a dear pick.`);
    return price ?? 0;
  };
  const counting = new Set(scored.map((one) => pickKey(one.pick)));
  return {
    points: stored.points,
    band,
    hits: stored.hitPoints,
    transfers: (await transfersIn(ctx, entry._id, gameweek)).length,
    rankMove,
    buffPlayed: week.buff !== null,
    globalAverage: average,
    captain: await captainOf(),
    starters: await Promise.all(scored.map(async ({ pick, points }) => ({ name: await name(pick), price: priceOf(pick), points }))),
    benchPoints: sum(allPicks(week.squad).filter((pick) => !counting.has(pickKey(pick))).map((pick) => pointsOf.get(pickKey(pick)) ?? 0)),
  };

  /** The Captain's week, the better of the two under Double Captain; one who played no game has 0. */
  async function captainOf(): Promise<ReceiverWeek["captain"]> {
    const captains = await Promise.all(
      captainsOf(week.armband).map(async (id) => {
        const key = playerKey(id);
        const by = multipliers.get(key) ?? 1;
        const series = await ctx.db.query("seriesPoints").withIndex("by_pick", (q) => q.eq("season", season._id).eq("key", key)).collect();
        const best = Math.max(0, ...series.filter((one) => one.gameweek === gameweek).map((one) => multiplied(one.points, by)));
        const pick = allPicks(week.squad).find((one) => pickKey(one) === key)!;
        return { name: await name(pick), points: multiplied(pointsOf.get(key) ?? 0, by), bestSeries: best };
      }),
    );
    return captains.sort((a, b) => b.points - a.points)[0]!;
  }
}

/** The private leagues both are in where `entry` is first or last on the table after `gameweek`. */
export async function sharedPlaces(ctx: QueryCtx, sender: Doc<"entries">, entry: Doc<"entries">, gameweek: number): Promise<LeagueStanding> {
  const theirs = new Set<Id<"leagues">>((await membershipsOf(ctx, entry._id)).map((row) => row.league));
  const shared = (await membershipsOf(ctx, sender._id)).filter((row) => theirs.has(row.league));
  const rows = (await Promise.all(shared.map((row) => ctx.db.get(row.league)))).filter((league) => league?.kind === "private").slice(0, LEAGUES_READ);
  const places: LeagueStanding = { topOf: [], bottomOf: [] };
  for (const league of rows) {
    const built = await builtTable(ctx, league._id, SEASON_TAB);
    const place = built === null ? null : await placeAfter(ctx, built, entry._id, gameweek);
    if (place === null || place.size < 2) continue;
    const named = { id: league._id, name: league.name };
    if (place.rank === 1) places.topOf.push(named);
    if (place.rank === place.size) places.bottomOf.push(named);
  }
  return places;
}

/** `entry`'s rank after `gameweek` on a league's kept season table, and the managers ranked on it then: from the table
 *  counted to it, or from the one counted a week on through its moves, as the next week's points come in before it is
 *  final. None for a manager not ranked then, or a table that counts neither week. */
async function placeAfter(ctx: QueryCtx, built: Doc<"leagueTableBuilds">, entry: Id<"entries">, gameweek: number): Promise<{ rank: number; size: number } | null> {
  if (built.upTo !== gameweek && built.upTo !== gameweek + 1) {
    console.warn(`League ${built.league}'s kept table counts gameweek ${built.upTo}, not ${gameweek}, so no top or bottom cheer line names it.`);
    return null;
  }
  const row = await keptRow(ctx, built, entry);
  if (row === null) return null;
  if (built.upTo === gameweek) return { rank: row.rank, size: built.size };
  if (built.before === undefined) {
    console.warn(`League ${built.league}'s kept table holds no size for a gameweek earlier until it is kept again, so no top or bottom cheer line names it.`);
    return null;
  }
  return row.move === null ? null : { rank: row.rank + row.move, size: built.before };
}
