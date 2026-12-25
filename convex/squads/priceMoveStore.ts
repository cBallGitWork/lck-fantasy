// Each deadline's price move stored (spec/02, Price moves; Craig, 30 Nov 2026): straight after a
// gameweek's deadline, its transfers and owners, and form up to the week before from stored games,
// move each pick once at most; the new prices are stored from the next gameweek, for its transfers.
// Form goes through the split's line from its first prices, stored with the season. The move is an
// action: form is read one gameweek a query and demand one page of managers a query, so each stays
// inside Convex's per-function read limits however late the season; one mutation then stores it whole.
import { paginationOptsValidator, type PaginationResult } from "convex/server";
import { v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalAction, internalMutation, internalQuery, type ActionCtx, type MutationCtx, type QueryCtx } from "../_generated/server";
import { hasOpenAlert, raiseAlert } from "../admin/alerts";
import { isSim, markPlaying, now } from "../admin/clock";
import { testManagersDue } from "../admin/testManagerDeadline";
import { errorText } from "../helpers";
import { sum } from "../../shared/sum";
import { JOB_CHECKS, watchedJob } from "../outbound/healthchecks";
import { deadlinePassed, findGameweek, gameweekOf, gameweeksOf, nextGameweek } from "../gameweeks/gameweek";
import { bookNext, pressArg } from "../gameweeks/entryGameweeks";
import { everyPage, gameweekSeriesPoints } from "../gameweeks/pointsStore";
import { academyOf, latestRows, pickOfPrice, pricedPickKey, pricedPickOf, priceRowsOf, requireSeasonById } from "../world/season";
import { moveSettingsOut } from "../world/gameweekSettings";
import { teamCodesOf } from "../world/teams";
import { nextPrices, type PriceWeek } from "./prices";
import { latestPicks } from "./storedWeek";

/** A season's gameweek, whose deadline's move is meant. */
const deadlineArgs = { season: v.id("seasons"), gameweek: v.number() };
type Deadline = { season: Id<"seasons">; gameweek: number };

/** What a run books once its move is stored: the deadlines still to move, then what is left of the sim's press. */
const nextRunArg = v.object({ gameweeks: v.array(v.number()), then: v.optional(pressArg) });

/** Each priced pick's points per series, one list per gameweek he played, oldest first, and whether he
 *  played the week before (spec/02: form moves only a pick who played that gameweek). */
const formArg = v.array(v.object({ key: v.string(), weekSeriesPoints: v.array(v.array(v.number())), playedLastWeek: v.boolean() }));
type Form = Infer<typeof formArg>;

/** Managers with a saved squad at the deadline (spec/02's "managers"), and each pick's owners and its
 *  transfers in less out since the last deadline. */
const demandArg = v.object({ managers: v.number(), picks: v.array(v.object({ key: v.string(), owners: v.number(), netTransfers: v.number() })) });
type Demand = Infer<typeof demandArg>;
type PickDemand = Demand["picks"][number];

/**
 * At each of `gameweeks`' deadlines in turn, the first now and each next in its own run once the one
 * before is stored: every priced pick moved once at most and stored from the next gameweek. A
 * split's first deadline doesn't move prices, nor does its last, as the next split starts on fresh
 * ones; both return `moved: null`. Transfers are the changes from each squad saved at the last
 * deadline; a new squad counts only as owners. At a later split's first deadline, each team no one
 * saved for the split is kept and fixed by Flol (splitBreakStore.ts). Each run is stored in `priceMoves`, so it runs once a
 * gameweek: a second is a broken call, said so. One that throws is an admin alert too, as Convex never
 * retries an action and the moves after it wait for it.
 * After the last, what is left of the sim's press (`then`): its points, so a kept team is scored as Flol
 * fixed it, then its test managers, who trade at the moved prices.
 */
export const movePrices = internalAction({
  args: { season: v.id("seasons"), gameweeks: v.array(v.number()), then: v.optional(pressArg) },
  handler: async (ctx, { season, gameweeks: [gameweek, ...rest], then }): Promise<{ moved: number | null }> => {
    if (gameweek === undefined) throw new Error("No gameweek to move prices at.");
    try {
      const result = await moveAt(ctx, { season, gameweek }, { gameweeks: rest, then });
      if (result === null) throw new Error(`Gameweek ${gameweek}'s price move is already stored.`);
      return result;
    } catch (e) {
      await ctx.runMutation(internal.squads.priceMoveStore.moveFailed, { season, gameweek, error: errorText(e) });
      throw e;
    }
  },
});

/** The real site's deadline job, on the server's clock (spec/02 and spec/03, After a deadline): each season's
 *  latest passed deadline whose move hasn't run gets it, straight after, in its own run; an earlier one is
 *  too late, so none is run late. Once it is stored and the next week's transfers open, its test managers
 *  make that week, once (#890). The sim's presses do both themselves, so it does nothing there. */
export const moveDuePrices = internalMutation({ args: {}, handler: async (ctx) => (isSim() ? undefined : bookDueMoves(ctx)) });

/** `moveDuePrices`' run: it reads gameweek rows only, never the settings each keeps (#888). */
export async function bookDueMoves(ctx: MutationCtx) {
  const at = await now(ctx);
  for (const season of await ctx.db.query("seasons").collect()) {
    const gameweeks = await gameweeksOf(ctx, season._id);
    await moveSettingsOut(ctx, gameweeks);
    const due = gameweeks.filter((gw) => deadlinePassed(gw.deadline, at)).at(-1);
    if (due === undefined) continue;
    if ((await moveRun(ctx, season._id, due.number)) === null) await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.moveAtDeadline, { season: season._id, gameweek: due.number });
    else if (await testManagersDue(ctx, season._id, gameweeks, at)) await ctx.scheduler.runAfter(0, internal.admin.testManagerDeadline.playTestManagers, { season: season._id });
  }
}

/** The cron's minute run (convex/crons.ts): the deadline job, pinging its Healthchecks check, which a
 *  mutation can't, so a job that stops running emails Craig. */
export const watchDeadlines = internalAction({
  args: {},
  handler: (ctx): Promise<null> => watchedJob(JOB_CHECKS.priceMoves, () => ctx.runMutation(internal.squads.priceMoveStore.moveDuePrices, {})),
});

/** One deadline's move for the deadline job: run once, its second call does nothing. One that can't
 *  run, such as a season with no price line, is an admin alert, once while it is open; the job tries
 *  again at its next run, so a fix lands before the gameweek's transfers open. One that throws
 *  part-way stores none of its prices, as `storeMove` stores them all at once. */
export const moveAtDeadline = internalAction({
  args: deadlineArgs,
  handler: async (ctx, args) => {
    try {
      await moveAt(ctx, args, { gameweeks: [] });
    } catch (e) {
      await ctx.runMutation(internal.squads.priceMoveStore.moveFailed, { ...args, error: errorText(e) });
    }
  },
});

/** A deadline's move that couldn't run, said to the admin once while its alert is open. */
export const moveFailed = internalMutation({
  args: { ...deadlineArgs, error: v.string() },
  handler: async (ctx, { season, gameweek, error }) => {
    // The press stops here: the next one runs the move again before it scores or plays anything (#768).
    await markPlaying(ctx, false);
    const names = [season, String(gameweek)];
    if (await hasOpenAlert(ctx, "priceMove", names)) return;
    const { season: { year }, competition: home } = await requireSeasonById(ctx, season, `Gameweek ${gameweek}`);
    const next = isSim() ? "and the sim's later moves, points and test managers wait for it" : "and the deadline job tries again each minute";
    const message = `Prices didn't move at ${home.name} ${year} gameweek ${gameweek}'s deadline, ${next}: ${error}`;
    await raiseAlert(ctx, { kind: "priceMove", message, names, season }, home);
  },
});

/** A gameweek's stored move; null before it has run. */
export const moveRun = (ctx: QueryCtx, season: Id<"seasons">, gameweek: number) =>
  ctx.db.query("priceMoves").withIndex("by_gameweek", (q) => q.eq("season", season).eq("gameweek", gameweek)).unique();

/** One deadline's move: what it reads gathered a query at a time, then stored whole with what `next`
 *  books. Null when it has run already, or another run stored it first. What it gathers is fixed by
 *  then: squads at the deadline, as it has passed, and form from the weeks before it; a stat corrected
 *  as it runs counts as one corrected just after it would. */
async function moveAt(ctx: ActionCtx, deadline: Deadline, next: Infer<typeof nextRunArg>): Promise<{ moved: number | null } | null> {
  const needs: MoveNeeds | null = await ctx.runQuery(internal.squads.priceMoveStore.moveNeeds, deadline);
  if (needs === null) return null;
  let form: Form = [];
  let demand: Demand = { managers: 0, picks: [] };
  if (needs.moves === null) {
    await everyPage((paginationOpts) => ctx.runMutation(internal.squads.splitBreakStore.keepSplitTeams, { ...deadline, paginationOpts }));
  } else {
    form = await formOf(ctx, deadline, needs.moves);
    demand = await demandOf(ctx, deadline);
  }
  return ctx.runMutation(internal.squads.priceMoveStore.storeMove, { ...deadline, form, demand, next });
}

/** The picks a deadline moves and how many weeks their form reads; null at one that moves none. */
type MoveNeeds = { moves: { keys: string[]; formWeeks: number } | null };

/** What the move at a deadline needs read; null when it has run already. */
export const moveNeeds = internalQuery({
  args: deadlineArgs,
  handler: async (ctx, deadline): Promise<MoveNeeds | null> => {
    const start = await moveStart(ctx, deadline);
    if (start === null) return null;
    const { market } = start;
    return { moves: market && { keys: [...market.rows.keys()], formWeeks: market.season.settings.prices.formWeeks } };
  },
});

/** The move at a deadline stored in one go: its prices, its run and the next run booked, or none of
 *  them. Null when it has run already, so a second run at once stores nothing. */
export const storeMove = internalMutation({
  args: { ...deadlineArgs, form: formArg, demand: demandArg, next: nextRunArg },
  handler: async (ctx, { season, gameweek, form, demand, next }): Promise<{ moved: number | null } | null> => {
    const start = await moveStart(ctx, { season, gameweek });
    if (start === null) return null;
    const moved = start.market === null ? null : await storePrices(ctx, gameweek, start.market, form, demand);
    await ctx.db.insert("priceMoves", { season, gameweek, at: start.at, moved });
    if (next.gameweeks.length > 0) await ctx.scheduler.runAfter(0, internal.squads.priceMoveStore.movePrices, { season, ...next });
    else if (next.then !== undefined) await bookNext(ctx, season, next.then);
    return { moved };
  },
});

/** When a deadline's move runs, and the prices it moves; null once it has run. */
async function moveStart(ctx: QueryCtx, { season, gameweek }: Deadline) {
  const current = await gameweekOf(ctx, season, gameweek);
  const at = await now(ctx);
  if (!deadlinePassed(current.deadline, at)) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its squads can still change.`);
  return (await moveRun(ctx, season, gameweek)) === null ? { at, market: await movingMarket(ctx, current) } : null;
}

type MovingMarket = NonNullable<Awaited<ReturnType<typeof movingMarket>>>;

/** The prices that move at `current`'s deadline, each pick's latest row up to it, with the season and
 *  the split's price line; null at a deadline that moves none. */
async function movingMarket(ctx: QueryCtx, current: Doc<"gameweeks">) {
  const { season: seasonId, number: gameweek, split } = current;
  const next = await nextGameweek(ctx, current);
  const opensSplit = (await findGameweek(ctx, seasonId, gameweek - 1))?.split !== split;
  if (opensSplit || next?.split !== split) return null;

  const stored = await priceRowsOf(ctx, seasonId);
  const rows = latestRows(stored, gameweek);
  // A player signed mid-split, priced from the next gameweek, has no price to move (spec/02, First prices).
  if (stored.some((row) => row.fromGameweek === gameweek + 1 && rows.has(pricedPickKey(row)))) throw new Error(`Gameweek ${gameweek + 1}'s prices are already stored.`);
  const season = (await ctx.db.get(seasonId))!;
  const priceLine = season.priceLines?.find((one) => one.split === split);
  if (priceLine === undefined) throw new Error(`Season ${seasonId} has no price line for split ${split}: form has nothing to be priced on.`);
  return { season, rows, priceLine };
}

/** The moved prices stored from the gameweek after `gameweek`; how many there were. */
async function storePrices(ctx: MutationCtx, gameweek: number, { season, rows, priceLine }: MovingMarket, form: Form, { managers, picks }: Demand): Promise<number> {
  const shareOf = new Map(priceLine.teamShares.map(({ team, share }) => [team, share]));
  const formOfPick = new Map(form.map((pick) => [pick.key, pick]));
  const demandFor = new Map(picks.map((pick) => [pick.key, pick]));
  const weeks: PriceWeek[] = [...rows].map(([key, { team, role, won, academy }]) => {
    const teamShare = shareOf.get(team);
    if (teamShare === undefined) throw new Error(`Team ${team} has no strength in split ${priceLine.split}'s price line.`);
    const read = formOfPick.get(key);
    if (read === undefined) throw new Error(`${key} was priced as gameweek ${gameweek}'s move ran, so his form wasn't read.`);
    const { owners, netTransfers } = demandFor.get(key) ?? { owners: 0, netTransfers: 0 };
    return { key, role, won, teamShare, weekSeriesPoints: read.weekSeriesPoints, playedThisWeek: read.playedLastWeek, netTransfers, owners, academy };
  });

  let moved = 0;
  for (const [key, won] of nextPrices(weeks, managers, priceLine.line, season.settings.prices)) {
    const row = rows.get(key)!;
    if (won === row.won) continue;
    await ctx.db.insert("prices", { season: season._id, fromGameweek: gameweek + 1, ...pricedPickOf(pickOfPrice(row)), won, ...academyOf(row), setBy: "move" });
    moved++;
  }
  return moved;
}

/** Each of `keys`' form, read from the week before `gameweek` back until each has his last
 *  `formWeeks` or the season's first. */
async function formOf(ctx: ActionCtx, { season, gameweek }: Deadline, { keys, formWeeks }: NonNullable<MoveNeeds["moves"]>): Promise<Form> {
  const form = new Map(keys.map((key) => [key, { key, weekSeriesPoints: [] as number[][], playedLastWeek: false }]));
  for (let week = gameweek - 1; week >= 1; week--) {
    for (const { key, series } of await ctx.runQuery(internal.squads.priceMoveStore.weekForm, { season, gameweek: week })) {
      const pick = form.get(key);
      if (pick === undefined) continue;
      if (pick.weekSeriesPoints.length < formWeeks) pick.weekSeriesPoints.unshift(series);
      if (week === gameweek - 1) pick.playedLastWeek = true;
    }
    if ([...form.values()].every((pick) => pick.weekSeriesPoints.length >= formWeeks)) break;
  }
  return [...form.values()];
}

/** One gameweek's points per series, for each pick who played in it. A week a query: each game's row
 *  holds its whole raw pages. */
export const weekForm = internalQuery({
  args: deadlineArgs,
  handler: async (ctx, { season: seasonId, gameweek }): Promise<{ key: string; series: number[] }[]> => {
    const { season, competition } = await requireSeasonById(ctx, seasonId, `Gameweek ${gameweek}`);
    const points = await gameweekSeriesPoints(ctx, season, await teamCodesOf(ctx, competition.name), gameweek);
    return [...points].map(([key, series]) => ({ key, series }));
  },
});

/** The deadline's demand, every page of its managers added up. */
async function demandOf(ctx: ActionCtx, deadline: Deadline): Promise<Demand> {
  const pages = await everyPage((paginationOpts): Promise<DemandPage> => ctx.runQuery(internal.squads.priceMoveStore.demandPage, { ...deadline, paginationOpts }));
  return { managers: sum(pages.map((page) => page.managers)), picks: addedUp(pages.flatMap((page) => page.picks)) };
}

/** Each pick's counts in one row. */
function addedUp(counts: readonly PickDemand[]): PickDemand[] {
  const picks = new Map<string, PickDemand>();
  for (const { key, owners, netTransfers } of counts) {
    const held = picks.get(key) ?? { key, owners: 0, netTransfers: 0 };
    picks.set(key, { key, owners: held.owners + owners, netTransfers: held.netTransfers + netTransfers });
  }
  return [...picks.values()];
}

type DemandPage = Demand & Pick<PaginationResult<unknown>, "continueCursor" | "isDone">;

/** The demand of one page of the season's entries; a squad first saved this gameweek counts only as
 *  owners. One last saved before it stood at the deadline before too, so it is read once. */
export const demandPage = internalQuery({
  args: { ...deadlineArgs, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season, gameweek, paginationOpts }): Promise<DemandPage> => {
    const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).paginate(paginationOpts);
    const counts: PickDemand[] = [];
    let managers = 0;
    for (const entry of entries.page) {
      const squad = await squadAt(ctx, entry._id, gameweek);
      if (squad === null) continue;
      managers++;
      const before = squad.savedFor < gameweek ? squad : await squadAt(ctx, entry._id, gameweek - 1);
      for (const key of squad.keys) counts.push({ key, owners: 1, netTransfers: before === null || before.keys.has(key) ? 0 : 1 });
      for (const key of before?.keys ?? []) if (!squad.keys.has(key)) counts.push({ key, owners: 0, netTransfers: -1 });
    }
    return { managers, picks: addedUp(counts), continueCursor: entries.continueCursor, isDone: entries.isDone };
  },
});

/** An entry's squad as it stood at `gameweek`'s deadline, by `pickKey`, and the gameweek it was saved for; null before its first. */
async function squadAt(ctx: QueryCtx, entry: Id<"entries">, gameweek: number): Promise<{ keys: Set<string>; savedFor: number } | null> {
  const picks = await latestPicks(ctx, entry, gameweek);
  return picks && { keys: new Set(picks.map(pricedPickKey)), savedFor: picks[0]!.gameweek };
}
