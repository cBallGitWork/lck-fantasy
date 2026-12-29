// The admin told, before a split's last stored deadline, that a stage of the split has no weeks stored, such as
// the LEC's play-offs, added once their dates are out (spec/10; #1198): until they are, that deadline's price
// move waits and the site shows the locked team. Run by the deadline job (convex/squads/priceMoveStore.ts).
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { raiseAlertOnce } from "../admin/alerts";
import { openGameweek, stagesToLoad } from "./gameweek";

/** Once the season's last stored week is the one open, or past its deadline, with a stage of its split still
 *  to load: one alert, ever, for that week. */
export async function alertStagesToLoad(ctx: MutationCtx, season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[], at: number): Promise<void> {
  const last = gameweeks.at(-1);
  if (last === undefined || (openGameweek(gameweeks, at) ?? last) !== last) return;
  const toLoad = stagesToLoad(season, gameweeks, last);
  if (toLoad.length === 0) return;
  const competition = await ctx.db.get(season.competition);
  if (competition === null) throw new Error(`Season ${season._id}'s competition is gone.`);
  const split = season.splits.find((one) => one.number === last.split)?.name ?? competition.name;
  const message =
    `${competition.name} ${season.year} gameweek ${last.number} is the last week stored for ${split}, but ${toLoad.join(" and ")} ${toLoad.length === 1 ? "has" : "have"} none. ` +
    "Load its weeks before that deadline: until then its price move waits, and the site shows the locked team.";
  await raiseAlertOnce(ctx, { kind: "stagesToLoad", message, names: [season._id, String(last.number)], season: season._id }, competition, "ever");
}
