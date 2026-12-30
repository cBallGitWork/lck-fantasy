// What the front door shows a visitor (spec/09, Picking as a guest; Craig, 10 Dec 2026): the players
// and coaches a sign-up buys, at the prices Save team would buy them at, the teams a favourite team
// is one of, the squad rules and the deadline the new team first scores from. Public: a guest reads it.
import type { Id } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { requirePrice } from "../squads/budget";
import type { Pick } from "../squads/squad";
import { gameweeksOf, openGameweek } from "../gameweeks/gameweek";
import { shownPick } from "../gameweeks/seasonSchedule";
import { findSeason, seasonArgs } from "../world/season";
import { isInviteOnly } from "./invites";
import { whyShut, type SignUpShut } from "./shut";
import { signUpMarket } from "./store";

/** One pick the list offers, at its price in won, under the name screens show, with an LEC player's nationality (`shownPick`). */
export type FrontDoorPick = Pick & { won: number; name: string; nationality?: string };

/** The front door's read: null before the season is stored or once every deadline has passed. */
export const frontDoor = query({
  args: seasonArgs,
  handler: async (ctx, args) => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const { season } = found;
    const at = await now(ctx);
    const market = await signUpMarket(ctx, args.competition, season, at);
    if (market === null) return null;
    const { settings } = season;
    const { gameweek } = market;
    const picks: FrontDoorPick[] = await Promise.all(
      [...market.roster.values()].map(async (pick) => ({ ...pick, won: requirePrice(pick, market.prices), ...(await shownPick(ctx, args, pick)) })),
    );
    return {
      /** The sim's moment, which its deadline is on; null on the real site, where a page has the real time. */
      simNow: isSim() ? at : null,
      split: season.splits.find((split) => split.number === gameweek.split)?.name ?? null,
      gameweek: gameweek.number,
      deadline: gameweek.deadline,
      /** When picking opens, while the next split's transfers are still shut: Pick your squad is shut till then. */
      opensAt: market.opensAt,
      /** Sign-up is by invite only, as in a closed test: Save team turns away an account with no invite (convex/signIn/store.ts). */
      inviteOnly: isInviteOnly(season),
      rules: { squad: market.squadSettings, budget: market.budget, autoFillGap: settings.autoFillGap },
      nameMax: settings.teamNameMaxLength,
      picks,
      teams: teamsByCode(market.teamCodes),
    };
  },
});

/** Null while a deadline is still to come, so sign-up is open; else why it is shut, while `frontDoor` reads null
 *  (`whyShut`). Public: a guest reads it. */
export const signUpShut = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<SignUpShut | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return "season";
    const { season, competition } = found;
    const gameweeks = await gameweeksOf(ctx, season._id);
    return openGameweek(gameweeks, await now(ctx)) === undefined ? whyShut(competition, season, gameweeks) : null;
  },
});

/** Each team once, by code, at its current row: the row Save team's favourite team names. */
export function teamsByCode(codes: Map<Id<"teams">, string>): { id: Id<"teams">; code: string }[] {
  const first = new Map<string, Id<"teams">>();
  for (const [id, code] of codes) if (!first.has(code)) first.set(code, id);
  return [...first].map(([code, id]) => ({ id, code }));
}
