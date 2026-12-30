// Flol's fix at the deadline where the team cap drops inside a split (spec/03, The cap dropping inside a split;
// Craig, 8 and 10 Dec 2026): a squad still over the cap then, or with the bank below zero once the knockouts'
// raise is gone, is fixed by splitBreak.ts's `fixSquadOverCap`, at no points cost. Run a page of managers at a
// time by the deadline's price move (priceMoveStore.ts), after it has read the week's transfers, and before the
// week scores. Its moves are kept in `capFixes`, never `transfers`, so no hit, price move or tie-break counts them,
// and Transfers shows them (`fixesShown`).
import { paginationOptsValidator } from "convex/server";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalMutation, type ActionCtx, type MutationCtx, type QueryCtx } from "../_generated/server";
import { now } from "../admin/clock";
import { deadlinePassed, gameweekIn, latestPassed } from "../gameweeks/gameweek";
import { everyPage } from "../gameweeks/pointsStore";
import { settledGameweeksOf, type SettledGameweek } from "../world/gameweekSettings";
import { pickOfPrice, pricedPickOf, requireSeasonById } from "../world/season";
import { marketAt } from "../world/markets";
import type { Prices } from "./budget";
import { deadlineArgs, type Deadline } from "./priceDemand";
import { onRoster, pickKey, type Pick, type Roster } from "./squad";
import { fixSquadOverCap } from "./splitBreak";
import { passArmband, savedWeek, writeWeek } from "./storedWeek";
import { weekRules } from "./weekRules";

/** The team cap `gameweek` drops to from the week before it in the same split, as Road to MSI's 3 drops back to 2
 *  (spec/10, Knockouts); null where it doesn't drop. */
export function capDropTo(gameweeks: readonly SettledGameweek[], gameweek: number): number | null {
  const week = gameweeks.find((one) => one.number === gameweek);
  const before = gameweeks.find((one) => one.number === gameweek - 1);
  if (week === undefined || before === undefined || before.split !== week.split) return null;
  const cap = weekRules(week).squad.teamCap;
  const was = weekRules(before).squad.teamCap;
  return cap !== null && was !== null && was > cap ? cap : null;
}

/** Every page of the season's managers fixed at `deadline`, its cap drop's. */
export async function fixSquadsAt(ctx: ActionCtx, deadline: Deadline): Promise<void> {
  await everyPage((paginationOpts): Promise<PageDone> => ctx.runMutation(internal.squads.capFixStore.fixPage, { ...deadline, paginationOpts }));
}

/** Where a page of managers left off. */
type PageDone = { continueCursor: string; isDone: boolean };

/** One page of the season's managers fixed at a cap drop's deadline, each squad as it stood at it. Run again, it
 *  changes nothing: a fixed squad is within the cap with the bank at zero or more. */
export const fixPage = internalMutation({
  args: { ...deadlineArgs, paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season: seasonId, gameweek, paginationOpts }): Promise<PageDone> => {
    const { season } = await requireSeasonById(ctx, seasonId, `Gameweek ${gameweek}'s cap fix`);
    const gameweeks = await settledGameweeksOf(ctx, season);
    if (!deadlinePassed(gameweekIn(gameweeks, seasonId, gameweek).deadline, await now(ctx))) throw new Error(`Gameweek ${gameweek}'s deadline hasn't passed: its squads can still be fixed by their managers.`);
    const cap = capDropTo(gameweeks, gameweek);
    if (cap === null) throw new Error(`The team cap doesn't drop at gameweek ${gameweek}: there is nothing for Flol to fix.`);
    const { prices, roster } = await marketAt(ctx, seasonId, gameweek);
    const market = { cap, pool: [...roster.values()], prices, roster };
    const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", seasonId)).paginate(paginationOpts);
    for (const entry of entries.page) await fixEntry(ctx, entry, gameweeks, gameweek, market);
    return { continueCursor: entries.continueCursor, isDone: entries.isDone };
  },
});

/** The cap and what is on sale at the deadline. */
interface FixMarket {
  cap: number;
  pool: Pick[];
  prices: Prices;
  roster: Roster;
}

/** One entry's saved squad fixed, if it needs it: the squad that comes back after a Limitless week too. Its bank
 *  is `entry.bank`, its transfers for the week after not open yet (spec/03, After a deadline): one saved there
 *  already is a fault, said so, as the fix would leave it holding a pick Flol sold. */
async function fixEntry(ctx: MutationCtx, entry: Doc<"entries">, gameweeks: readonly SettledGameweek[], gameweek: number, { cap, pool, prices, roster }: FixMarket) {
  const stored = await savedWeek(ctx, entry._id, gameweeks, gameweek);
  if (stored === null) return;
  const fix = fixSquadOverCap(onRoster(stored.squad, roster), entry.bank ?? 0, cap, pool, prices, stored.buyPrices);
  if (fix.moves.length === 0) return;
  const later = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", entry._id).gt("gameweek", gameweek)).first();
  if (later !== null) throw new Error(`Entry ${entry._id} saved gameweek ${later.gameweek} before Flol fixed gameweek ${gameweek}'s squad.`);
  const buyPrices = new Map(stored.buyPrices);
  for (const move of fix.moves) {
    buyPrices.set(pickKey(move.in), move.inPrice);
    await ctx.db.insert("capFixes", {
      entry: entry._id,
      gameweek,
      out: pricedPickOf(move.out),
      in: pricedPickOf(move.in),
      outPrice: move.outPrice,
      inPrice: move.inPrice,
      outBuyPrice: stored.buyPrices.get(pickKey(move.out))!,
    });
  }
  // A sold Captain's armband passes as when a manager sells him (spec/04; Craig, 10 Dec 2026).
  await writeWeek(ctx, entry._id, gameweek, { squad: fix.squad, armband: passArmband(stored, fix.squad), buyPrices }, true);
  if (entry.bank !== null) await ctx.db.patch(entry._id, { bank: fix.bank });
}

/** What Transfers shows of Flol's fix (spec/03; Craig, 8 Dec 2026): the moves it made at the latest deadline
 *  passed, when that is in `shown`'s split, with the deadline they were made at; null with none. */
export async function fixesShown(ctx: QueryCtx, entry: Id<"entries">, gameweeks: readonly Doc<"gameweeks">[], shown: Doc<"gameweeks">, at: number) {
  const fixedAt = latestPassed(gameweeks, at);
  if (fixedAt === undefined || fixedAt.split !== shown.split) return null;
  const rows = await ctx.db.query("capFixes").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", fixedAt.number)).collect();
  return rows.length === 0 ? null : { at: fixedAt.deadline, transfers: rows.map((row) => ({ out: pickOfPrice(row.out), in: pickOfPrice(row.in) })) };
}
