// What Home alone reads of the manager's own (spec/12, Home; #817): the team name and the deadlines to come. What it shows of
// every manager is allManagers.ts's, a read they all share (#1204). The rest of the page is Points' and Pick Team's own reads.
import { query, type QueryCtx } from "../_generated/server";
import { isSim, now } from "../admin/clock";
import { entryOf, requireSignedIn } from "../signIn/store";
import { findSeason, seasonArgs } from "../world/season";
import { deadlinePassed, gameweeksOf } from "./gameweek";

export interface HomeFacts {
  teamName: string;
  /** The sim's clock, null on the real site, for the page to count down by. */
  simNow: number | null;
  /** Every deadline still to come, soonest first. */
  deadlines: { split: number; gameweek: number; at: number }[];
}

/** The signed-in manager's; null with no team this season. */
export const homeFacts = query({
  args: seasonArgs,
  handler: async (ctx, args): Promise<HomeFacts | null> => ownFacts(ctx, await requireSignedIn(ctx), args),
});

/** `account`'s facts for the season `names` names; null with no team in it. Reads no week's counts or prices, so a save to the open week leaves it be. */
export async function ownFacts(ctx: QueryCtx, account: string, names: { competition: string; year: number }): Promise<HomeFacts | null> {
  const found = await findSeason(ctx, names.competition, names.year);
  const entry = found && (await entryOf(ctx, account, found.season._id));
  if (found === null || entry === null) return null;
  const at = await now(ctx);
  const gameweeks = await gameweeksOf(ctx, found.season._id);
  return {
    teamName: entry.teamName,
    simNow: isSim() ? at : null,
    deadlines: gameweeks.filter((one) => !deadlinePassed(one.deadline, at)).map(({ split, number, deadline }) => ({ split, gameweek: number, at: deadline })),
  };
}
