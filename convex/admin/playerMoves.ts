// A player moving team mid-split (spec/01; Craig, 8 Dec 2026): an admin names his new team, and from
// the gameweek being picked for his price rows list him with it, at the price he had. Every squad
// holding him keeps him, even over the cap; its next confirm must bring that team back within it
// (convex/squads/weekStore.ts). No bank is topped up. His points stay his: a player is scored by his
// handle, whichever team's games he plays in. The season file loaded again leaves him where the admin
// put him (convex/world/season.ts).
import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "../_generated/server";
import { gameweeksOf, openGameweek } from "../gameweeks/gameweek";
import { refuse } from "../refusal";
import { moveRun } from "../squads/priceMoveStore";
import { playerKey } from "../squads/squad";
import { academyOf, isWeeklyMove, onSaleRows, pickName, pickOfPrice, priceRowsOf, requireSeason, seasonArgs } from "../world/season";
import { storeMarkets } from "../world/markets";
import { codesByOeId } from "../world/teams";
import { requireAdmin } from "./access";
import { now } from "./clock";
import { playedSeason } from "./seasonReport";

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

/** A player an admin can move: his handle, which the move names him by, his name as screens show it, and his team's code. */
export interface MovablePlayer {
  handle: string;
  name: string;
  team: string;
}

/** The Corrections tab's player moves: the season being played, null before the competition has one. */
export interface PlayerMoves {
  season: { label: string; year: number } | null;
  /** The gameweek a move would start from; null once every deadline has passed. */
  gameweek: number | null;
  /** The codes of the teams with a player or a coach on sale in it. */
  teams: string[];
  /** Every player on sale in it, by team then name. */
  players: MovablePlayer[];
}

/** The players on sale in the gameweek being picked for, and the teams they can move to. */
export const playerMoves = query({
  args: { competition: v.string() },
  handler: async (ctx, { competition }): Promise<PlayerMoves> => {
    await requireAdmin(ctx);
    const season = await playedSeason(ctx, competition);
    if (season === undefined) return { season: null, gameweek: null, teams: [], players: [] };
    const { year } = season;
    const label = `${competition} ${year}`;
    const gameweeks = await gameweeksOf(ctx, season._id);
    const open = openGameweek(gameweeks, await now(ctx));
    if (open === undefined) return { season: { label, year }, gameweek: null, teams: [], players: [] };
    const onSale = [...onSaleRows(await priceRowsOf(ctx, season._id), gameweeks, open.number).values()];
    const players = await Promise.all(
      onSale.flatMap((row) => (row.handle === undefined ? [] : [pickName(ctx, { competition, year }, pickOfPrice(row)).then((name) => ({ handle: row.handle!, name, team: row.team }))])),
    );
    return {
      season: { label, year },
      gameweek: open.number,
      teams: [...new Set(onSale.map((row) => row.team))].sort(),
      players: players.sort((a, b) => a.team.localeCompare(b.team) || a.name.localeCompare(b.name)),
    };
  },
});

/** An admin moves a player to another team of the competition, from the gameweek being picked for;
 *  returns that gameweek's number. */
export const movePlayer = mutation({
  args: { ...seasonArgs, handle: v.string(), team: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return movePlayerFor(ctx, args);
  },
});

/** `movePlayer` once the admin is checked; the sim's feed trouble moves its players this way too (simTrouble.ts). */
export async function movePlayerFor(ctx: MutationCtx, args: { competition: string; year: number; handle: string; team: string }) {
  const { competition, season } = await requireSeason(ctx, args.competition, args.year);
  if (![...codesByOeId(competition.name).values()].includes(args.team)) throw refuseMove({ rule: "noSuchTeam", team: args.team });
  const gameweeks = await gameweeksOf(ctx, season._id);
  const open = openGameweek(gameweeks, await now(ctx));
  if (open === undefined) throw refuseMove({ rule: "seasonOver" });
  // A row stored before the move at the deadline before would stop that move storing its prices.
  if (open.number > 1 && (await moveRun(ctx, season._id, open.number - 1)) === null) throw refuseMove({ rule: "pricesMoving", gameweek: open.number });

  const his = (await priceRowsOf(ctx, season._id)).filter((row) => row.role !== "coach" && row.handle === args.handle);
  const current = onSaleRows(his, gameweeks, open.number).get(playerKey(args.handle));
  if (current === undefined) throw refuseMove({ rule: "noSuchPlayer", handle: args.handle });
  if (current.team === args.team) throw refuseMove({ rule: "sameTeam", team: args.team });

  for (const row of his) if (row.fromGameweek >= open.number) await ctx.db.patch(row._id, { team: args.team, setBy: "admin", ...(isWeeklyMove(row) && { weeklyMove: true }) });
  if (current.fromGameweek < open.number) {
    await ctx.db.insert("prices", { season: season._id, fromGameweek: open.number, team: args.team, role: current.role, handle: args.handle, won: current.won, ...academyOf(current), setBy: "admin" });
  }
  await storeMarkets(ctx, season._id, open.number);
  return { gameweek: open.number };
}
