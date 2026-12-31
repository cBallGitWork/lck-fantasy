// The top scorer in each role in a season's last final gameweek, as bare flol.gg shows them (spec/16, One account, two
// regions). Public, the same for everyone: one stored row of figures, one market and five names, whatever the season holds.
import { query } from "../_generated/server";
import { PLAYER_ROLES, type PlayerRole } from "../squads/squad";
import { marketAt } from "../world/markets";
import { findSeason, pickName, seasonArgs } from "../world/season";
import { gameweeksOf, lastFinal } from "./gameweek";
import { unpricedPick } from "./unpricedPick";
import { figuresOf } from "./weekFigures";

/** A role's top scorer: the name screens show, his team, and his own points, no Captain's in them. */
export interface TopScorer {
  role: PlayerRole;
  name: string;
  team: string;
  points: number;
}

/** The last final gameweek's, in role order; null before one is final. Level on points, the dearer player that week goes
 *  first, then the first by handle, as All managers breaks a tie (allManagers.ts). */
export const topScorers = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<{ gameweek: number; scorers: TopScorer[] } | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    const final = found && lastFinal(await gameweeksOf(ctx, found.season._id));
    if (!final) return null;
    const { season, number: gameweek } = final;
    const figures = await figuresOf(ctx, { season, gameweek });
    if (figures === null) return null;
    const { roster, prices } = await marketAt(ctx, season, gameweek);
    // No price that week sorts last among the level; it only breaks ties.
    const wonOf = (key: string) => prices.get(key) ?? 0;
    const best = new Map<PlayerRole, TopScorer>();
    // The most points first, so the walk ends once each role has its one.
    for (const { key, points } of [...figures.picks].sort((a, b) => b.points - a.points || wonOf(b.key) - wonOf(a.key) || a.key.localeCompare(b.key, "en"))) {
      if (best.size === PLAYER_ROLES.length) break;
      // One with no price that week, as a player signed mid-split may have (spec/02), by the role he last played in it.
      const pick = roster.get(key) ?? (await unpricedPick(ctx, args.competition, season, key, gameweek));
      if (pick.role === "coach" || best.has(pick.role)) continue;
      best.set(pick.role, { role: pick.role, name: await pickName(ctx, args, pick), team: pick.teamId, points });
    }
    return { gameweek, scorers: PLAYER_ROLES.flatMap((role) => best.get(role) ?? []) };
  },
});
