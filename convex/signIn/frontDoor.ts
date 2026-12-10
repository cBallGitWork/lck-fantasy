// What the front door shows a visitor (spec/09, Picking as a guest; Craig, 10 Dec 2026): the players
// and coaches a sign-up buys, at the prices Save team would buy them at, the teams a favourite team
// is one of, the squad rules and the deadline the new team first scores from. Public: a guest reads it.
import type { Id } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { now } from "../admin/clock";
import { findGameweek } from "../gameweeks/gameweek";
import { requirePrice } from "../squads/budget";
import type { Pick } from "../squads/squad";
import { findSeason, pickName, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";
import { signUpMarket } from "./store";

/** One pick the list offers, at its price in won, under the name screens show (`pickName`). */
export type FrontDoorPick = Pick & { won: number; name: string };

/** The front door's read: null before the season is stored or once every deadline has passed. */
export const frontDoor = query({
  args: seasonArgs,
  handler: async (ctx, args) => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const { season } = found;
    const market = await signUpMarket(ctx, args.competition, season._id, await now(ctx));
    if (market === null) return null;
    const gameweek = await findGameweek(ctx, season._id, market.firstGameweek);
    if (gameweek === null) throw new Error(`Gameweek ${market.firstGameweek} of ${args.competition} ${args.year} is gone.`);
    const { settings } = season;
    const picks: FrontDoorPick[] = await Promise.all(
      [...market.roster.values()].map(async (pick) => ({ ...pick, won: requirePrice(pick, market.prices), name: await pickName(ctx, pick) })),
    );
    return {
      split: season.splits.find((split) => split.number === gameweek.split)?.name ?? null,
      gameweek: gameweek.number,
      deadline: gameweek.deadline,
      rules: { squad: settings.squad, budget: settings.budget, autoFillGap: settings.autoFillGap },
      nameMax: settings.teamNameMaxLength,
      picks,
      teams: teamsByCode(await teamCodesOf(ctx, args.competition)),
    };
  },
});

/** Each team once, by code, at its current row: the row Save team's favourite team names. */
function teamsByCode(codes: Map<Id<"teams">, string>): { id: Id<"teams">; code: string }[] {
  const first = new Map<string, Id<"teams">>();
  for (const [id, code] of codes) if (!first.has(code)) first.set(code, id);
  return [...first].map(([code, id]) => ({ id, code }));
}
