// Who Stats lists beyond those on sale (spec/12, Stats): everyone with a counted week, so his card and his weeks
// still show him, at his last price, or none where he has never been priced (#1157, #1201).
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { pickKey, type Pick } from "../squads/squad";
import { latestRows, pickOfPrice } from "../world/season";
import { shownPick, type RosterPick } from "./seasonSchedule";
import { unpricedPick } from "./unpricedPick";

/** Anyone Stats lists: on sale, or off sale with a counted week (`left`), at his last price or, never priced, none
 *  (`won` null). */
export type ListedPick = Omit<RosterPick, "won"> & {
  won: number | null;
  /** One with a counted week this season and no price in the gameweek being picked for: off sale, listed at his last
   *  price and team so his card and his weeks in Stats still show him (#1157). */
  left?: true;
};

/** Everyone with a counted week in `rows` and off sale in `gameweek`, each at his latest price row up to it: his last
 *  price and team (#1157); one with no price row by his last series, at no price (spec/02: a player signed mid-split is
 *  off sale until an admin prices him). */
export async function leftPicks(ctx: QueryCtx, names: { competition: string; year: number }, season: Id<"seasons">, onSale: readonly RosterPick[], rows: readonly Doc<"weekStats">[], prices: readonly Doc<"prices">[], gameweek: number): Promise<ListedPick[]> {
  const listed = new Set(onSale.map(pickKey));
  const counted = new Set(rows.flatMap((row) => row.picks.filter((pick) => pick.series > 0).map((pick) => pick.key)));
  const latest = latestRows(prices, gameweek);
  const listedAs = async (pick: Pick, won: number | null): Promise<ListedPick> => ({ ...pick, won, ...(await shownPick(ctx, names, pick)), left: true });
  return Promise.all(
    [...counted].flatMap((key) => {
      if (listed.has(key)) return [];
      const row = latest.get(key);
      if (row === undefined) return [unpricedPick(ctx, names.competition, season, key).then((pick) => listedAs(pick, null))];
      return [listedAs(pickOfPrice(row), row.won)];
    }),
  );
}
