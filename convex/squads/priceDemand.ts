// A deadline's demand for its price move (spec/02, Price moves; priceMoveStore.ts): the managers with a saved squad,
// and each pick's owners and net transfers, read one page of managers a query so each stays inside Convex's read limits.
import { paginationOptsValidator, type PaginationResult } from "convex/server";
import { v, type Infer } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { internalQuery, type ActionCtx, type QueryCtx } from "../_generated/server";
import { sum } from "../../shared/sum";
import { gameweeksOf, splitStart } from "../gameweeks/gameweek";
import { everyPage } from "../gameweeks/pointsStore";
import { pricedPickKey } from "../world/season";
import { latestPicks } from "./storedWeek";

/** A season's gameweek, whose deadline's move is meant. */
export const deadlineArgs = { season: v.id("seasons"), gameweek: v.number() };
export type Deadline = { season: Id<"seasons">; gameweek: number };

/** Managers with a saved squad at the deadline (spec/02's "managers"), and each pick's owners and its
 *  transfers in less out since the last deadline. */
export const demandArg = v.object({ managers: v.number(), picks: v.array(v.object({ key: v.string(), owners: v.number(), netTransfers: v.number() })) });
export type Demand = Infer<typeof demandArg>;
type PickDemand = Demand["picks"][number];

/** The deadline's demand, every page of its managers added up. */
export async function demandOf(ctx: ActionCtx, deadline: Deadline): Promise<Demand> {
  const pages = await everyPage((paginationOpts): Promise<DemandPage> => ctx.runQuery(internal.squads.priceDemand.demandPage, { ...deadline, paginationOpts }));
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
    const from = splitStart(await gameweeksOf(ctx, season), gameweek);
    const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season)).paginate(paginationOpts);
    const counts: PickDemand[] = [];
    let managers = 0;
    for (const entry of entries.page) {
      const squad = await squadAt(ctx, entry._id, gameweek, from);
      if (squad === null) continue;
      managers++;
      const before = squad.savedFor < gameweek ? squad : await squadAt(ctx, entry._id, gameweek - 1, from);
      for (const key of squad.keys) counts.push({ key, owners: 1, netTransfers: before === null || before.keys.has(key) ? 0 : 1 });
      for (const key of before?.keys ?? []) if (!squad.keys.has(key)) counts.push({ key, owners: 0, netTransfers: -1 });
    }
    return { managers, picks: addedUp(counts), continueCursor: entries.continueCursor, isDone: entries.isDone };
  },
});

/** An entry's squad as it stood at `gameweek`'s deadline, by `pickKey`, and the gameweek it was saved for; null
 *  with none since `from`, the split's first gameweek. */
async function squadAt(ctx: QueryCtx, entry: Id<"entries">, gameweek: number, from: number): Promise<{ keys: Set<string>; savedFor: number } | null> {
  const picks = await latestPicks(ctx, entry, gameweek, from);
  return picks && { keys: new Set(picks.map(pricedPickKey)), savedFor: picks[0]!.gameweek };
}
