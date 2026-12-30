// The break between two splits (spec/03, Between the splits), as every page in it reads it: the split that
// ended, and when the next one's transfers open. Public: the front door shows it to a visitor.
import type { Id } from "../_generated/dataModel";
import { query } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { teamsByCode } from "../signIn/frontDoor";
import { lastFinal } from "./gameweek";
import { transferWeek } from "../squads/storedWeek";
import { stagesToLoad } from "./gameweek";
import { settledGameweeksOf } from "../world/gameweekSettings";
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

/** Null until a split's last gameweek is final, so once its last series is, while a stage of it has no weeks stored, after a closed test once the next split's weeks are stored, and again from the next split's first final
 *  week. The break itself ends when the next transfers open: the page's clock says when, as a read here isn't run again for time passing. */
export const betweenSplits = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<BetweenSplits | null> => {
    const found = await findSeason(ctx, args.competition, args.year);
    if (found === null) return null;
    const { season, competition } = found;
    const at = await now(ctx);
    const gameweeks = await settledGameweeksOf(ctx, season, at);
    const last = lastFinal(gameweeks);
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
  },
});
