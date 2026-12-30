// The break between two splits (spec/03, Between the splits), as every page in it reads it: the split that
// ended, and when the next one's transfers open. Public: the front door shows it to a visitor.
import type { Id } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { teamsByCode } from "../signIn/frontDoor";
import { deadlinePassed, lastFinal, stagesToLoad } from "./gameweek";
import { transferWeek } from "../squads/storedWeek";
import { settledGameweeksOf, type SettledGameweek } from "../world/gameweekSettings";
import { findSeason, seasonArgs } from "../world/season";
import { teamCodesOf } from "../world/teams";

/** A split over, and the next. */
export interface BetweenSplits {
  /** The sim's clock, null on the real site, for a page to count down by. */
  simNow: number | null;
  /** The split that ended, by number and name, and its last gameweek. */
  split: number;
  name: string;
  gameweek: number;
  /** The next split: when its transfers open, and its first deadline; null until its dates are out. */
  next: { split: number; name: string; opensAt: number; deadline: number } | null;
  /** The teams a favourite team is one of. */
  teams: { id: Id<"teams">; code: string }[];
}

/** The break, its split ending on the gameweek `endOf` picks from the season's settled ones at its clock; null with none. */
async function breakRead(ctx: QueryCtx, args: { competition: string; year: number }, endOf: (gameweeks: SettledGameweek[], at: number) => SettledGameweek | undefined): Promise<BetweenSplits | null> {
  const found = await findSeason(ctx, args.competition, args.year);
  if (found === null) return null;
  const { season, competition } = found;
  const at = await now(ctx);
  const gameweeks = await settledGameweeksOf(ctx, season, at);
  const last = endOf(gameweeks, at);
  if (last === undefined) return null;
  const after = gameweeks.find((one) => one.number === last.number + 1);
  if (after?.split === last.split || after?.firstPlayedSplit === true || stagesToLoad(season, gameweeks, last).length > 0) return null;
  const nameOf = (split: number) => season.splits.find((one) => one.number === split)?.name ?? competition.name;
  return {
    simNow: isSim() ? at : null,
    split: last.split,
    name: nameOf(last.split),
    gameweek: last.number,
    next: after === undefined ? null : { split: after.split, name: nameOf(after.split), opensAt: transferWeek(gameweeks, after, after.number, competition.timeZone).opensAt, deadline: after.deadline },
    teams: teamsByCode(await teamCodesOf(ctx, args.competition)),
  };
}

/** Null until a split's last gameweek is final, so once its last series is, while a stage of it has no weeks stored, after a closed test once the next split's weeks are stored, and again from the next split's first final
 *  week. The break itself ends when the next transfers open: the page's clock says when, as a read here isn't run again for time passing. */
export const betweenSplits = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<BetweenSplits | null> => breakRead(ctx, args, (gameweeks) => lastFinal(gameweeks)),
});

/** A split's last days with the next split's dates not out: from its last deadline until that gameweek is final, while no
 *  stage of it has weeks still to load. A manager with no team that split sees the break's empty squad then, with nothing
 *  to press (Craig, 30 Dec 2026). Null otherwise, the next split's weeks stored included. */
export const lastDays = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<BetweenSplits | null> =>
    breakRead(ctx, args, (gameweeks, at) => {
      const last = gameweeks.at(-1);
      return last !== undefined && last.state !== "final" && deadlinePassed(last.deadline, at) ? last : undefined;
    }),
});
