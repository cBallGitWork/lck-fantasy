// A gameweek's figures over every manager, stored in one row (`weekFigures`; #758), so a page anyone can
// open never reads every manager: Points' Average and average Captain (spec/12, Points), the Highest and
// whose it is, and each pick's points, effective ownership (spec/12, Home) and how many managers have him
// counting, which gives the Series line's Average; with the Perfect score (perfectScore.ts). Each page of managers is tallied as its points are
// stored (entryGameweeks.ts), and convex/gameweeks/finishWeek.ts keeps the sum.
import { paginationOptsValidator } from "convex/server";
import { v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, internalQuery, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { highest, pickHeld } from "../schema";
import { captainTakes } from "../squads/buffs";
import { multiplied } from "../squads/carry";
import { playerKey, type Pick as SquadPick, type SquadSettings } from "../squads/squad";
import { weekRules } from "../squads/weekRules";
import { settledGameweekOf } from "../world/gameweekSettings";
import { findSeason, requireSeasonById, seasonArgs } from "../world/season";
import { marketAt } from "../world/markets";
import { sum } from "../../shared/sum";
import { perfectScore } from "./perfectScore";
import { storedGameweek } from "./pointsStore";
import { weighPicks } from "./starAndFlop";
import { average } from "./weekAverage";
import { addStats, countStats, keepSeriesPoints, keepStats } from "./weekStats";
import { pickStats, seriesPoint, type SeriesPoint } from "./weekStatsTable";
import { scoreLineup, weekLineup, type PickWeekPoints } from "./weekPoints";

/** Some managers' share of a gameweek's figures: how many score in it, their totals and their Captains'
 *  points added up, the highest of them, and how they hold each pick; with every pick's points, counts and series points so far. */
export const weekTally = v.object({
  managers: v.number(),
  totals: v.number(),
  captains: v.number(),
  highest,
  held: v.array(v.object(pickHeld)),
  points: v.array(v.object({ key: v.string(), points: v.number() })),
  stats: v.array(pickStats),
  series: v.array(seriesPoint),
});
export type WeekTally = Infer<typeof weekTally>;

/** One page of managers tallied. */
export interface TallyPage {
  tally: WeekTally;
  continueCursor: string;
  isDone: boolean;
}

/** A page of managers' share, from the page as read, its picks' points and their series points; one whose team doesn't score yet is left out. */
export function tallyOf({ weeks, games, rules }: Pick<Awaited<ReturnType<typeof storedGameweek>>, "weeks" | "games" | "rules">, points: PickWeekPoints, series: SeriesPoint[], subsMade: boolean): WeekTally {
  const scored = [...weeks.values()].map(({ entry, week }) => ({
    entry: entry._id,
    points: scoreLineup(week, points, rules, subsMade).total,
    captain: multiplied(points.weekPoints.get(playerKey(week.armband.captain)) ?? 0, captainTakes(week.buff, rules.captainMultiplier)),
  }));
  const held = weighPicks([...weeks.values()].map(({ week }) => weekLineup(week, points.played, rules, subsMade)));
  return {
    managers: scored.length,
    totals: sum(scored.map((one) => one.points)),
    captains: sum(scored.map((one) => one.captain)),
    highest: highestOf(scored.map(({ entry, points: total }) => ({ entry, points: total }))),
    held: [...held].map(([key, one]) => ({ key, ...one })),
    points: [...points.weekPoints].map(([key, one]) => ({ key, points: one })),
    stats: countStats([...weeks.values()].map(({ owned }) => owned), games, points.weekPoints, rules),
    series,
  };
}

type Highest = NonNullable<WeekTally["highest"]>;

/** The most points; level, whoever made their team first, the order entries are read in. */
const highestOf = (scored: readonly Highest[]): Highest | null => scored.reduce<Highest | null>((best, one) => (best === null || one.points > best.points ? one : best), null);

/** Every page's share added up. A pick's points and series points are the last page's, the newest read. */
export function addTallies(pages: readonly TallyPage[]): WeekTally {
  const tallies = pages.map((page) => page.tally);
  const held = new Map<string, WeekTally["held"][number]>();
  for (const { key, counting, weight } of tallies.flatMap((tally) => tally.held)) {
    const so = held.get(key) ?? { key, counting: 0, weight: 0 };
    held.set(key, { key, counting: so.counting + counting, weight: so.weight + weight });
  }
  return {
    managers: sum(tallies.map((tally) => tally.managers)),
    totals: sum(tallies.map((tally) => tally.totals)),
    captains: sum(tallies.map((tally) => tally.captains)),
    highest: highestOf(tallies.flatMap((tally) => tally.highest ?? [])),
    held: [...held.values()],
    points: tallies.at(-1)!.points,
    stats: addStats(tallies.map((tally) => tally.stats)),
    series: tallies.at(-1)!.series,
  };
}

const weekArgs = { season: v.id("seasons"), gameweek: v.number() };
type Week = { season: Id<"seasons">; gameweek: number };

/** A gameweek nobody has scored in yet. */
const NOTHING_PLAYED: PickWeekPoints = { gamePoints: new Map(), weekPoints: new Map(), played: new Set() };

/** A page of managers tallied with nothing stored, before anyone has scored: who holds each pick. */
export const tallyPage = internalQuery({
  args: { ...weekArgs, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season, gameweek, paginationOpts }): Promise<TallyPage> => {
    const stored = await storedGameweek(ctx, season, gameweek, paginationOpts);
    return { tally: tallyOf(stored, NOTHING_PLAYED, [], false), continueCursor: stored.continueCursor, isDone: stored.isDone };
  },
});

/** A gameweek's stored figures; null before its deadline's. */
export const figuresOf = (ctx: QueryCtx, { season, gameweek }: Week): Promise<Doc<"weekFigures"> | null> =>
  ctx.db.query("weekFigures").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).unique();

/** What a gameweek's Perfect score is worked out on: everyone it had a price for, under the rules it ran on, its stage's
 *  team cap (3 in the knockouts, spec/10) and the Captain's multiplier. */
export interface PerfectRules {
  roster: SquadPick[];
  squad: Pick<SquadSettings, "starterSlots" | "teamCap">;
  captainMultiplier: number;
}

async function perfectRulesOf(ctx: QueryCtx, { season: seasonId, gameweek }: Week): Promise<PerfectRules> {
  const { season } = await requireSeasonById(ctx, seasonId, `Gameweek ${gameweek}`);
  const settled = await settledGameweekOf(ctx, season, gameweek);
  const { roster } = await marketAt(ctx, seasonId, gameweek);
  const { starterSlots, teamCap } = weekRules(settled).squad;
  return { roster: [...roster.values()], squad: { starterSlots, teamCap }, captainMultiplier: settled.runsUnder.settings.carryMultiplier };
}

/** A gameweek's Perfect score on its stored points, by `pickKey`. */
async function perfectScoreOf(ctx: QueryCtx, week: Week, points: ReadonlyMap<string, number>): Promise<number | null> {
  const { roster, squad, captainMultiplier } = await perfectRulesOf(ctx, week);
  return perfectScore(roster, points, squad, captainMultiplier);
}

/** A gameweek's figures, Stats' counts and series points from its tally, in place of those before. `scored`: a series of it counts, or
 *  nobody has scored, and there is no Average, Highest or Perfect score yet (Craig, 9 Dec 2026). */
export async function keepFigures(ctx: MutationCtx, week: Week, tally: WeekTally, scored: boolean): Promise<void> {
  const points = new Map(tally.points.map((one) => [one.key, one.points]));
  const held = new Map(tally.held.map((one) => [one.key, one]));
  const row = {
    ...week,
    managers: tally.managers,
    average: scored ? average(tally.totals, tally.managers) : null,
    captain: scored ? average(tally.captains, tally.managers) : null,
    highest: scored ? tally.highest : null,
    perfect: scored ? await perfectScoreOf(ctx, week, points) : null,
    picks: [...new Set([...held.keys(), ...points.keys()])].map((key) => ({ counting: 0, weight: 0, ...held.get(key), key, points: points.get(key) ?? 0 })),
  };
  await keepStats(ctx, week, tally.managers, tally.stats);
  await keepSeriesPoints(ctx, week, tally.series);
  const before = await figuresOf(ctx, week);
  if (before === null) await ctx.db.insert("weekFigures", row);
  else await ctx.db.replace(before._id, row);
}

/** `tallyPage`'s figures kept, before anyone has scored. */
export const storeFigures = internalMutation({
  args: { ...weekArgs, tally: weekTally },
  handler: async (ctx, { tally, ...week }): Promise<null> => {
    await keepFigures(ctx, week, tally, false);
    return null;
  },
});

/** What the pages read of a gameweek's figures. */
export interface WeekFigures {
  /** How many managers' teams score in it. */
  managers: number;
  /** Null before anyone has scored, as the average Captain and the Highest. */
  average: number | null;
  captain: number | null;
  /** The most points, and whose team has them: null for one since gone. */
  highest: { points: number; team: { entry: Id<"entries">; teamName: string } | null } | null;
  /** The Perfect score: the most a team could have scored in it (spec/12). Null too in a week stored before it was kept. */
  perfect: number | null;
  /** Every pick who counts for a manager or has points, by `pickKey`: his points in the week's final series,
   *  his effective ownership (0.5 is 50%), and how many managers have him counting, with no multiplier. */
  picks: { key: string; points: number; effectiveOwnership: number; counting: number }[];
}

/** A gameweek's figures, the same for everyone, signed in or not; null for one not the season's, or before its deadline. */
export const weekFigures = query({
  args: { ...seasonArgs, gameweek: v.number() },
  handler: async (ctx, { competition, year, gameweek }): Promise<WeekFigures | null> => {
    const found = await findSeason(ctx, competition, year);
    const row = found && (await figuresOf(ctx, { season: found.season._id, gameweek }));
    if (row === null) return null;
    const top = row.highest && (await ctx.db.get(row.highest.entry));
    return {
      managers: row.managers,
      average: row.average,
      captain: row.captain,
      highest: row.highest && { points: row.highest.points, team: top && { entry: top._id, teamName: top.teamName } },
      perfect: row.perfect ?? null,
      picks: row.picks.map(({ key, points, weight, counting }) => ({ key, points, effectiveOwnership: row.managers === 0 ? 0 : weight / row.managers, counting })),
    };
  },
});

/** A gameweek's Perfect score rules, so Points works it out on the week's points as they stand, live ones in, as its total
 *  is (#1066); null for one not the season's, or before its deadline's figures are in. */
export const perfectRules = query({
  args: { ...seasonArgs, gameweek: v.number() },
  handler: async (ctx, { competition, year, gameweek }): Promise<PerfectRules | null> => {
    const found = await findSeason(ctx, competition, year);
    if (found === null) return null;
    const week = { season: found.season._id, gameweek };
    return (await figuresOf(ctx, week)) === null ? null : perfectRulesOf(ctx, week);
  },
});
