// Each deadline's price move stored (spec/02, Price moves; Craig, 30 Nov 2026): straight after a
// gameweek's deadline, its transfers and owners, and form up to the week before from stored games,
// move each pick a step at most; the new prices are stored from the next gameweek, for its transfers.
// Form goes through the split's line from its first prices, stored with the season.
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalAction, internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { hasOpenAlert, raiseAlert } from "../admin/alerts";
import { isSim, now } from "../admin/clock";
import { errorText } from "../helpers";
import { JOB_CHECKS, watchedJob } from "../outbound/healthchecks";
import { deadlinePassed, findGameweek, gameweekOf, gameweeksOf, nextGameweek } from "../gameweeks/gameweek";
import { gameweekSeriesPoints } from "../gameweeks/pointsStore";
import { academyOf, pickOfPrice, pricedPickOf, priceRowsOf, pricesFor } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { nextPrices, type PriceSettings, type PriceWeek } from "./prices";
import { pickKey } from "./squad";
import { keepSplitTeams } from "./splitBreakStore";
import { latestPicks } from "./storedWeek";

/**
 * At each of `gameweeks`' deadlines in turn, the first now and each next in its own run once the one
 * before is stored: every priced pick moved a step at most and stored from the next gameweek. A
 * split's first deadline doesn't move prices, nor does its last, as the next split starts on fresh
 * ones; both return `moved: null`. Transfers are the changes from each squad saved at the last
 * deadline; a new squad counts only as owners. At a later split's first deadline, each team no one
 * saved for the split is kept and fixed by Flol (splitBreakStore.ts). Each run is stored in `priceMoves`, so it runs once a
 * gameweek: a second is a broken call, said so.
 * With `thenTestManagers`, the season's test managers make their week after the last
 * (convex/admin/testManagerDeadline.ts).
 */
export const movePrices = internalMutation({
  args: { season: v.id("seasons"), gameweeks: v.array(v.number()), thenTestManagers: v.optional(v.boolean()) },
  handler: async (ctx, { season, gameweeks: [gameweek, ...rest], thenTestManagers }) => {
    if (gameweek === undefined) throw new Error("No gameweek to move prices at.");
    const result = await moveAt(ctx, season, gameweek);
    if (rest.length > 0) await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.movePrices, { season, gameweeks: rest, thenTestManagers });
    // Test managers trade at the moved prices, so they make their week once the last move is stored.
    else if (thenTestManagers === true) await ctx.scheduler.runAfter(0, internal.admin.testManagerDeadline.playTestManagers, { season });
    return result;
  },
});

/**
 * The real site's deadline job, on the server's clock (spec/02 and spec/03, After a deadline): each
 * season's latest passed deadline whose move hasn't run gets it, straight after, in its own run. Only
 * the latest: once the next deadline passes, an earlier move is too late, so none is run late.
 * The sim's presses run their own moves at each deadline they pass, so it does nothing there.
 */
export const moveDuePrices = internalMutation({
  args: {},
  handler: async (ctx) => {
    if (isSim()) return;
    const at = await now(ctx);
    for (const season of await ctx.db.query("seasons").collect()) {
      const due = (await gameweeksOf(ctx, season._id)).filter((gw) => deadlinePassed(gw.deadline, at)).at(-1);
      if (due === undefined || (await moveRun(ctx, season._id, due.number)) !== null) continue;
      await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.moveAtDeadline, { season: season._id, gameweek: due.number });
    }
  },
});

/** The cron's minute run (convex/crons.ts): the deadline job, pinging its Healthchecks check, which a
 *  mutation can't, so a job that stops running emails Craig. */
export const watchDeadlines = internalAction({
  args: {},
  handler: (ctx): Promise<null> => watchedJob(JOB_CHECKS.priceMoves, () => ctx.runMutation(internal.squads.priceMoveStore.moveDuePrices, {})),
});

/** One deadline's move for the deadline job: run once, its second call does nothing. One that can't
 *  run, such as a season with no price line, is an admin alert, once while it is open; the job tries
 *  again at its next run, so a fix lands before the gameweek's transfers open. The move is a mutation
 *  of its own, so one that throws part-way stores none of its prices. */
export const moveAtDeadline = internalAction({
  args: { season: v.id("seasons"), gameweek: v.number() },
  handler: async (ctx, args) => {
    try {
      await ctx.runMutation(internal.squads.priceMoveStore.moveOnce, args);
    } catch (e) {
      await ctx.runMutation(internal.squads.priceMoveStore.moveFailed, { ...args, error: errorText(e) });
    }
  },
});

/** The deadline job's move: nothing once it has run. */
export const moveOnce = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number() },
  handler: async (ctx, { season, gameweek }) => {
    if ((await moveRun(ctx, season, gameweek)) === null) await moveAt(ctx, season, gameweek);
  },
});

/** A deadline's move that couldn't run, said to the admin once while its alert is open. */
export const moveFailed = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), error: v.string() },
  handler: async (ctx, { season, gameweek, error }) => {
    const names = [season, String(gameweek)];
    if (await hasOpenAlert(ctx, "priceMove", names)) return;
    const { year, competition } = (await ctx.db.get(season))!;
    const home = (await ctx.db.get(competition))!;
    const message = `Prices didn't move at ${home.name} ${year} gameweek ${gameweek}'s deadline, and the deadline job tries again each minute: ${error}`;
    await raiseAlert(ctx, { kind: "priceMove", message, names }, home);
  },
});

/** A gameweek's stored move; null before it has run. */
export const moveRun = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).unique();

async function moveAt(ctx: MutationCtx, seasonId: Id<"seasons">, gameweek: number): Promise<{ moved: number | null }> {
  const current = await gameweekOf(ctx, seasonId, gameweek);
  const at = await now(ctx);
  if (!deadlinePassed(current.deadline, at)) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its squads can still change.`);
  if ((await moveRun(ctx, seasonId, gameweek)) !== null) throw new Error(`Gameweek ${gameweek}'s price move is already stored.`);
  const moved = await movedAt(ctx, current);
  await keepSplitTeams(ctx, current);
  await ctx.db.insert("priceMoves", { season: seasonId, gameweek, at, moved });
  return { moved };
}

/** How many prices the move at `current`'s deadline stored, or null at a deadline that moves none. */
async function movedAt(ctx: MutationCtx, current: Doc<"gameweeks">): Promise<number | null> {
  const { season: seasonId, number: gameweek, split } = current;
  const next = await nextGameweek(ctx, current);
  const opensSplit = (await findGameweek(ctx, seasonId, gameweek - 1))?.split !== split;
  if (opensSplit || next?.split !== split) return null;

  const rows = await priceRowsOf(ctx, seasonId);
  const prices = pricesFor(rows, gameweek);
  // A player signed mid-split, priced from the next gameweek, has no price to move (spec/02, First prices).
  if (rows.some((row) => row.fromGameweek === gameweek + 1 && prices.has(pickKey(pickOfPrice(row))))) throw new Error(`Gameweek ${gameweek + 1}'s prices are already stored.`);
  const season = (await ctx.db.get(seasonId))!;
  const priceLine = season.priceLines?.find((one) => one.split === split);
  if (priceLine === undefined) throw new Error(`Season ${seasonId} has no price line for split ${split}: form has nothing to be priced on.`);
  const shareOf = new Map(priceLine.teamShares.map(({ team, share }) => [team, share]));

  const pickOf = new Map(rows.map((row) => [pickKey(pickOfPrice(row)), row]));
  const form = await formOf(ctx, season, gameweek, [...prices.keys()], season.settings.prices);
  const { managers, owners, netTransfers } = await demand(ctx, seasonId, gameweek);
  const weeks: PriceWeek[] = [...prices].map(([key, won]) => {
    const { team, role, academy } = pickOf.get(key)!;
    const teamShare = shareOf.get(team);
    if (teamShare === undefined) throw new Error(`Team ${team} has no strength in split ${split}'s price line.`);
    const { weekSeriesPoints, playedLastWeek } = form.get(key)!;
    return { key, role, won, teamShare, weekSeriesPoints, playedThisWeek: playedLastWeek, netTransfers: netTransfers.get(key) ?? 0, owners: owners.get(key) ?? 0, academy };
  });

  let moved = 0;
  for (const [key, won] of nextPrices(weeks, managers, priceLine.line, season.settings.prices)) {
    if (won === prices.get(key)) continue;
    const row = pickOf.get(key)!;
    await ctx.db.insert("prices", { season: seasonId, fromGameweek: gameweek + 1, ...pricedPickOf(pickOfPrice(row)), won, ...academyOf(row), setBy: "move" });
    moved++;
  }
  return moved;
}

/** Each pick's points per series, one list per gameweek he played, oldest first, from the week
 *  before `gameweek` back until each has his last `formWeeks` or the season's first; and whether he
 *  played the week before (spec/02: form moves only a pick who played that gameweek). */
async function formOf(ctx: QueryCtx, season: Doc<"seasons">, gameweek: number, keys: readonly string[], { formWeeks }: PriceSettings) {
  const competition = await ctx.db.get(season.competition);
  if (competition === null) throw new Error(`Season ${season._id} has lost its competition.`);
  const codes = await teamCodesOf(ctx, competition.name);
  const form = new Map(keys.map((key) => [key, { weekSeriesPoints: [] as number[][], playedLastWeek: false }]));
  for (let week = gameweek - 1; week >= 1; week--) {
    const points = await gameweekSeriesPoints(ctx, season, codes, week);
    for (const [key, series] of points) {
      const pick = form.get(key);
      if (pick === undefined) continue;
      if (pick.weekSeriesPoints.length < formWeeks) pick.weekSeriesPoints.unshift(series);
      if (week === gameweek - 1) pick.playedLastWeek = true;
    }
    if ([...form.values()].every((pick) => pick.weekSeriesPoints.length >= formWeeks)) break;
  }
  return form;
}

/** Every entry with a saved squad at the deadline (spec/02's "managers"), each pick's owners, and its
 *  transfers in less out since the last deadline; a squad first saved this gameweek counts only as owners. */
async function demand(ctx: QueryCtx, season: Id<"seasons">, gameweek: number) {
  const owners = new Map<string, number>();
  const netTransfers = new Map<string, number>();
  const add = (counts: Map<string, number>, key: string, by: number) => counts.set(key, (counts.get(key) ?? 0) + by);
  let managers = 0;
  for (const entry of await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).collect()) {
    const squad = await squadAt(ctx, entry._id, gameweek);
    if (squad === null) continue;
    managers++;
    for (const key of squad) add(owners, key, 1);
    const before = await squadAt(ctx, entry._id, gameweek - 1);
    if (before === null) continue;
    for (const key of squad) if (!before.has(key)) add(netTransfers, key, 1);
    for (const key of before) if (!squad.has(key)) add(netTransfers, key, -1);
  }
  return { managers, owners, netTransfers };
}

/** An entry's squad as saved at `gameweek`'s deadline, by `pickKey`; null before its first. */
async function squadAt(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<Set<string> | null> {
  const picks = await latestPicks(ctx, entry, gameweek);
  return picks && new Set(picks.map((pick) => pickKey(pickOfPrice(pick))));
}
