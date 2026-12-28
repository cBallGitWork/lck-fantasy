// Split 2 is a reset (spec/03, Between the splits; Craig, 10 and 24 Dec 2026): every team is wiped, and
// every manager picks one again from an empty pitch, with the split's budget at its prices, as in the
// season's first week. One with none at a deadline scores zero that week and can pick for the next.
import { mutation, type MutationCtx } from "../_generated/server";
import { firstCaptain } from "../signIn/signUp";
import { buyPricesAt } from "./budget";
import { allPicks, squadArg, squadProblems, type Squad } from "./squad";
import { bankAtSplitStart } from "./splitBreak";
import { writeWeek } from "./storedWeek";
import { weekRules } from "./weekRules";
import { openNewTeamWeek, refuseOnMarket, refuseOverBudget, refuseWeek, requireAccount, weekArgs, type Saver, type WeekArgs } from "./weekStore";

/** Save a later split's team on its empty pitch, for its first week or, missed, any after it (spec/03):
 *  nine picks within the squad's rules and the split's budget at its prices, the priciest starting
 *  player Captain, as at sign-up (spec/09). Refused before the window opens and once a team is saved for the split, whose changes
 *  are transfers then. Returns the bank and the Captain. */
export const saveSplitTeam = mutation({
  args: { ...weekArgs, squad: squadArg },
  handler: async (ctx, args) => saveSplitTeamFor(ctx, await requireAccount(ctx, args, "transfers"), args),
});

/** `saveSplitTeam` for `saver`. */
export async function saveSplitTeamFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { squad: Squad }) {
  // Its window is checked as the week opens.
  const { entry, gameweek, prices, roster } = await openNewTeamWeek(ctx, saver, args);
  const picks = allPicks(args.squad);
  refuseOnMarket(picks, prices, roster);
  const rules = weekRules(gameweek);
  const problems = squadProblems(args.squad, rules.squad);
  if (problems.length > 0) throw refuseWeek({ rule: "squad", problems });
  const { budget } = gameweek.runsUnder.settings;
  const bank = budget === null ? null : bankAtSplitStart(args.squad, prices, budget);
  refuseOverBudget(bank, rules.raise);

  const captain = firstCaptain(args.squad, prices);
  await writeWeek(ctx, entry._id, gameweek.number, { squad: args.squad, armband: { captain }, buyPrices: buyPricesAt(args.squad, prices) });
  await ctx.db.patch(entry._id, { bank });
  return { bank, captain };
}
