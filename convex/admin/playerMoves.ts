// A player moving team mid-split (spec/01; Craig, 8 Dec 2026): an admin names his new team, and from
// the gameweek being picked for his price rows list him with it, at the price he had. Every squad
// holding him keeps him, even over the cap; its next confirm must bring that team back within it
// (convex/squads/weekStore.ts). No bank is topped up. His points stay his: a player is scored by his
// handle, whichever team's games he plays in.
import { v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import { deadlinePassed, gameweeksOf } from "../gameweeks/gameweek";
import { refuse } from "../refusal";
import { moveRun } from "../squads/priceMoveStore";
import { pickKey } from "../squads/squad";
import { pickOfPrice, priceRowsOf, pricesFor, requireSeason, seasonArgs } from "../world/season";
import { codesByOeId } from "../world/teams";
import { adminPassword, requireAdmin } from "./access";
import { now } from "./clock";

/** Why a move was refused, for the admin page to say. */
export type PlayerMoveRefusal =
  /** No player of that handle is on sale in the gameweek. */
  | { rule: "noSuchPlayer"; handle: string }
  | { rule: "noSuchTeam"; team: string }
  | { rule: "sameTeam"; team: string }
  /** Every deadline has passed: no gameweek is left to move him in. */
  | { rule: "seasonOver" }
  /** The deadline before has passed and its prices haven't moved yet; the move waits for them. */
  | { rule: "pricesMoving"; gameweek: number };

const refuseMove = refuse<PlayerMoveRefusal>;

/** An admin moves a player to another team of the competition, from the gameweek being picked for;
 *  returns that gameweek's number. */
export const movePlayer = mutation({
  args: { password: adminPassword, ...seasonArgs, handle: v.string(), team: v.string() },
  handler: async (ctx, { password, ...args }) => {
    requireAdmin(password);
    return movePlayerFor(ctx, args);
  },
});

/** `movePlayer` once the admin is checked. */
export async function movePlayerFor(ctx: MutationCtx, args: { competition: string; year: number; handle: string; team: string }) {
  const { competition, season } = await requireSeason(ctx, args.competition, args.year);
  if (![...codesByOeId(competition.name).values()].includes(args.team)) throw refuseMove({ rule: "noSuchTeam", team: args.team });
  const at = await now(ctx);
  const gameweeks = await gameweeksOf(ctx, season._id);
  const open = gameweeks.find((one) => !deadlinePassed(one.deadline, at));
  if (open === undefined) throw refuseMove({ rule: "seasonOver" });
  // A row stored before the move at the deadline before would stop that move storing its prices.
  if (open.number > 1 && (await moveRun(ctx, season._id, open.number - 1)) === null) throw refuseMove({ rule: "pricesMoving", gameweek: open.number });

  const rows = await priceRowsOf(ctx, season._id);
  const his = rows.filter((row) => row.role !== "coach" && row.handle === args.handle);
  const current = his.filter((row) => row.fromGameweek <= open.number).at(-1);
  if (current === undefined) throw refuseMove({ rule: "noSuchPlayer", handle: args.handle });
  if (current.team === args.team) throw refuseMove({ rule: "sameTeam", team: args.team });

  for (const row of his) if (row.fromGameweek >= open.number) await ctx.db.patch(row._id, { team: args.team });
  if (current.fromGameweek < open.number) {
    const won = pricesFor(rows, open.number).get(pickKey(pickOfPrice(current)))!;
    await ctx.db.insert("prices", { season: season._id, fromGameweek: open.number, team: args.team, role: current.role, handle: args.handle, won });
  }
  return { gameweek: open.number };
}
