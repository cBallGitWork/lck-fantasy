// One wipe for a season (spec/10, The road to launch; #742, #768): its teams, squads, leagues, points and
// test managers go, a batch at a time, each batch booking the next; its competition, teams, prices and
// gameweeks stay, as do real managers' accounts, so everyone starts fresh. On a sim site the season's
// gameweeks, prices and alerts go too, with every game and, last, the clock, ready for the next load
// (spec/15, Where). The Sim page's Wipe runs it on staging; on the live site it is run by hand, by name,
// and refused while a gameweek is live, as the five-minute job would store its points again (#1328).
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id, TableNames } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { clearFollowing } from "../following/page";
import { isOpen } from "../gameweeks/finishWeek";
import { gameweeksOf, latestPassed, openGameweek } from "../gameweeks/gameweek";
import { forgetCarriedPicks, forgetWeekPicks } from "../squads/storedWeek";
import { deleteLeague } from "../leagues/privateLeagues";
import { membershipsOf } from "../leagues/rows";
import { requireSeason, seasonArgs } from "../world/season";
import { isSim, markPlaying, now, simClock } from "./clock";

/** Entries cleared per batch: each has a season's picks, transfers and points. */
const ENTRIES_A_BATCH = 10;
/** Leagues deleted per batch, each empty by then. */
const LEAGUES_A_BATCH = 50;
/** Games and pages deleted per batch: a page is about 150 KB, as is a game stored before #785 that
 *  still carries its own. */
const GAMES_A_BATCH = 15;
/** Any other rows deleted per batch. */
const ROWS_A_BATCH = 400;

/** One batch of the first thing still there, then the next batch; `more` is false once all is gone. The first
 *  batch alone looks for a live week, so a deadline passing mid-wipe never leaves it half done. */
export const wipeSeason = internalMutation({
  args: { ...seasonArgs, started: v.optional(v.boolean()) },
  handler: async (ctx, { started, ...args }): Promise<{ more: boolean }> => {
    const { season } = await requireSeason(ctx, args.competition, args.year);
    if (started !== true && !isSim()) await refuseLiveWeek(ctx, season._id);
    const steps = [...gameSteps(ctx, season._id), ...(isSim() ? simSteps(ctx, season._id) : [])];
    for (const step of steps) {
      if ((await step()) === 0) continue;
      await markPlaying(ctx, true);
      await ctx.scheduler.runAfter(0, internal.admin.wipe.wipeSeason, { ...args, started: true });
      return { more: true };
    }
    // The clock goes last: while it is there, the Sim page's keys wait for the wipe.
    const clock = isSim() ? await simClock(ctx) : null;
    if (clock !== null) await ctx.db.delete(clock._id);
    return { more: false };
  },
});

/** Throws, naming the week, while one is past its deadline and not final: the five-minute job would store its points again. */
async function refuseLiveWeek(ctx: MutationCtx, season: Id<"seasons">) {
  const at = await now(ctx);
  const live = (await gameweeksOf(ctx, season)).find((gameweek) => isOpen(gameweek, at));
  if (live !== undefined) throw new Error(`Gameweek ${live.number} is live: wipe once it's final, or its points come back.`);
}

/** A batch of one kind of row deleted: how many, 0 once none is left. */
type Step = () => Promise<number>;

/** What a season's managers made. Entries go before leagues, so a league has no members left to read. */
const gameSteps = (ctx: MutationCtx, season: Id<"seasons">): Step[] => [
  // First, so no league table counts a week whose points are going.
  () => unmarkPoints(ctx, season),
  // Before the entries, so no kept table names one that's gone.
  async () => clearRows(ctx, await ctx.db.query("leagueRows").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("leagueTableBuilds").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  () => clearEntries(ctx, season),
  () => clearLeagues(ctx, season),
  async () => clearRows(ctx, await ctx.db.query("cheers").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("weekFigures").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("weekPicks").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("weekStats").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("seriesPoints").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("deadlineTiers").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("tierPicks").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("testManagerWeeks").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("testManagerLeagues").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
];

/** What the sim's load and presses stored: a sim site holds no games but the sim's. */
const simSteps = (ctx: MutationCtx, season: Id<"seasons">): Step[] => [
  async () => clearRows(ctx, await ctx.db.query("liveFrames").take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("simTroubles").take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("scheduledSeries").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("gameStats").take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("gameLineups").take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("series").take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("gamePages").take(GAMES_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("gameRows").take(GAMES_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("games").take(GAMES_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("gameweekSettings").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  async () => clearRows(ctx, await ctx.db.query("markets").withIndex("by_gameweek", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
  // Else the next run's unplaced game, told once ever, would raise nothing.
  async () => clearRows(ctx, await ctx.db.query("alerts").withIndex("by_season_kind", (q) => q.eq("season", season)).take(ROWS_A_BATCH)),
];

async function clearRows(ctx: MutationCtx, rows: readonly Doc<TableNames>[]): Promise<number> {
  for (const row of rows) await ctx.db.delete(row._id);
  return rows.length;
}

/** A batch of the season's entries, and each test manager left with no team in any region. */
async function clearEntries(ctx: MutationCtx, season: Id<"seasons">): Promise<number> {
  const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).take(ENTRIES_A_BATCH);
  for (const entry of entries) {
    await clearEntry(ctx, entry._id);
    const manager = await ctx.db.get(entry.manager);
    if (manager?.testStyle === undefined) continue;
    const elsewhere = await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).first();
    if (elsewhere !== null) continue;
    await clearFollowing(ctx, manager._id);
    // His league writes and wrong codes, counted against his account.
    const { account } = manager;
    await clearRows(ctx, await ctx.db.query("accountWrites").withIndex("by_account", (q) => q.eq("account", account)).collect());
    await clearRows(ctx, await ctx.db.query("wrongCodes").withIndex("by_account", (q) => q.eq("account", account)).collect());
    await ctx.db.delete(manager._id);
  }
  return entries.length;
}

/** Each gameweek with points stored counted as without them; the gameweeks stay on the live site. */
async function unmarkPoints(ctx: MutationCtx, season: Id<"seasons">): Promise<number> {
  const marked = (await gameweeksOf(ctx, season)).filter((gameweek) => gameweek.pointsIn === true);
  for (const { _id } of marked) await ctx.db.patch(_id, { pointsIn: undefined, counted: undefined, tablesDue: undefined });
  return marked.length;
}

async function clearLeagues(ctx: MutationCtx, season: Id<"seasons">): Promise<number> {
  const leagues = await ctx.db.query("leagues").withIndex("by_kind", (q) => q.eq("season", season)).take(LEAGUES_A_BATCH);
  for (const league of leagues) await deleteLeague(ctx, league._id);
  return leagues.length;
}

/** An entry gone with everything it made, and its part of the open gameweek's All managers counts; a week whose deadline
 *  has passed keeps them. With no week open, the last passed week carries them on without it (#1329). */
export async function clearEntry(ctx: MutationCtx, entry: Id<"entries">) {
  const held = await ctx.db.get(entry);
  const gameweeks = held ? await gameweeksOf(ctx, held.season) : [];
  const at = await now(ctx);
  const open = openGameweek(gameweeks, at);
  const passed = latestPassed(gameweeks, at);
  if (open) await forgetWeekPicks(ctx, entry, open.number);
  else if (passed) await forgetCarriedPicks(ctx, entry, passed.number);
  const memberships = await membershipsOf(ctx, entry);
  for (const membership of memberships) {
    const league = await ctx.db.get(membership.league);
    // A private league goes with its maker, who can never leave it, and takes this membership with it.
    if (league?.kind === "private" && league.maker === entry) await deleteLeague(ctx, league._id);
    else await ctx.db.delete(membership._id);
  }
  const picks = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const limitless = await ctx.db.query("limitlessPicks").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const transfers = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const fixes = await ctx.db.query("capFixes").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const plays = await ctx.db.query("buffPlays").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const weeks = await ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const finishes = await ctx.db.query("seasonFinishes").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  const groups = await ctx.db.query("overallGroups").withIndex("by_entry", (q) => q.eq("entry", entry)).collect();
  await clearRows(ctx, [...picks, ...limitless, ...transfers, ...fixes, ...plays, ...weeks, ...finishes, ...groups]);
  await ctx.db.delete(entry);
}
