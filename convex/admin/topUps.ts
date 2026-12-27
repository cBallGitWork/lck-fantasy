// Top-ups (spec/03, Top-ups; docs/decisions.md, as FPL's AFCON one): when something outside managers'
// control wrecks squads, such as a team swapping a starter mid-split, an admin tops every manager's free
// transfers up to the cap for a gameweek. The mark is the gameweek's, read by `transferWeek`; the
// gameweek is the next whose deadline is to come, as a passed one's transfers are settled.
import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { deadlinePassed, findGameweek, gameweeksOf } from "../gameweeks/gameweek";
import { requireAdmin } from "./access";
import { now } from "./clock";
import { playedSeason } from "./seasonReport";

/** The Top-ups tab's read: the season being played, the gameweek a top-up would be for, and those topped up. */
export interface TopUps {
  /** `LCK 2027`, or null before the competition has a season. */
  season: string | null;
  /** The next gameweek whose deadline is to come, and whether it is topped up; null once every deadline has passed. */
  next: { gameweek: number; deadline: number; toppedUp: boolean } | null;
  /** Every gameweek topped up, in number order. */
  toppedUp: number[];
}

/** The competition's top-ups, in the season being played. */
export const topUps = query({
  args: { competition: v.string() },
  handler: async (ctx, { competition }): Promise<TopUps> => {
    await requireAdmin(ctx);
    const season = await playedSeason(ctx, competition);
    if (season === undefined) return { season: null, next: null, toppedUp: [] };
    const gameweeks = await gameweeksOf(ctx, season._id);
    const at = await now(ctx);
    const next = gameweeks.find((gameweek) => !deadlinePassed(gameweek.deadline, at));
    return {
      season: `${competition} ${season.year}`,
      next: next === undefined ? null : { gameweek: next.number, deadline: next.deadline, toppedUp: next.toppedUp === true },
      toppedUp: gameweeks.filter((gameweek) => gameweek.toppedUp === true).map((gameweek) => gameweek.number),
    };
  },
});

/** An admin tops every manager's free transfers up to the cap for `gameweek`, of the season being played.
 *  Refused for a gameweek whose deadline has passed, as its transfers are settled, and for one already topped up. */
export const topUp = mutation({
  args: { competition: v.string(), gameweek: v.number() },
  handler: async (ctx, { competition, gameweek: number }): Promise<void> => {
    await requireAdmin(ctx);
    const season = await playedSeason(ctx, competition);
    if (season === undefined) throw new Error(`No ${competition} season is stored.`);
    const gameweek = await findGameweek(ctx, season._id, number);
    if (gameweek === null) throw new Error(`${competition} ${season.year} has no gameweek ${number}.`);
    if (deadlinePassed(gameweek.deadline, await now(ctx))) throw new Error(`Gameweek ${number}'s deadline has passed: its transfers are settled.`);
    if (gameweek.toppedUp === true) throw new Error(`Gameweek ${number} is already topped up.`);
    await ctx.db.patch(gameweek._id, { toppedUp: true });
  },
});
