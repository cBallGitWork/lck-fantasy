// Split 2 is a reset (spec/03, Between the splits; Craig, 10 Dec 2026): in its window every manager
// picks a team again from an empty pitch, with the split's budget at its prices, as in the season's
// first week. One who saves none by its first deadline keeps his Split 1 team at Split 2's prices, and
// Flol fixes it there and then (splitBreak.ts), the price move's deadline job running it.
import type { Doc } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { sum } from "../../shared/sum";
import { findGameweek } from "../gameweeks/gameweek";
import { firstCaptain } from "../signIn/signUp";
import { marketAt, settingsOf } from "../world/season";
import { requirePrice } from "./budget";
import { allPicks, onRoster, pickKey, squadArg, squadProblems, type Squad } from "./squad";
import { bankAtSplitStart, fixSquadForSplit } from "./splitBreak";
import { passArmband, storedWeek, transferWeek, weekRules, writeWeek } from "./storedWeek";
import { openWeek, refuseLocked, refuseOnMarket, refuseWeek, requireAccount, weekArgs, type WeekArgs } from "./weekStore";

/** Save a later split's first team, on its empty pitch (spec/03): nine picks within the squad's rules
 *  and the split's budget at its prices, the priciest starting player Captain, as at sign-up
 *  (spec/09). Refused before the window opens and once a team is saved for the split, whose changes
 *  are transfers then. Returns the bank and the Captain. */
export const saveSplitTeam = internalMutation({
  args: { ...weekArgs, squad: squadArg },
  handler: async (ctx, args) => saveSplitTeamFor(ctx, await requireAccount(ctx, args, "transfers"), args),
});

/** `saveSplitTeam` for `account`. */
export async function saveSplitTeamFor(ctx: MutationCtx, account: string, args: WeekArgs & { squad: Squad }) {
  const { at, season, zone, entry, gameweeks, gameweek, prices, roster } = await openWeek(ctx, account, args, true);
  refuseLocked(transferWeek(season, gameweeks, gameweek, entry, zone), at);
  const picks = allPicks(args.squad);
  refuseOnMarket(picks, prices, roster);
  const rules = weekRules(season, gameweek);
  const problems = squadProblems(args.squad, rules.squad);
  if (problems.length > 0) throw refuseWeek({ rule: "squad", problems });
  const { budget } = settingsOf(season, gameweek).settings;
  const bank = budget === null ? null : budget - sum(picks.map((pick) => requirePrice(pick, prices)));
  if (bank !== null && rules.raise !== null && bank + rules.raise < 0) throw refuseWeek({ rule: "overBudget", bank });

  const captain = firstCaptain(args.squad, prices);
  const buyPrices = new Map(picks.map((pick) => [pickKey(pick), requirePrice(pick, prices)]));
  await writeWeek(ctx, entry._id, gameweek.number, { squad: args.squad, armband: { captain }, buyPrices });
  await ctx.db.patch(entry._id, { bank });
  return { bank, captain };
}

/** At a later split's first deadline, `current`, each entry that saved no team for the split keeps
 *  its Split 1 team at the split's prices, its bank the split's budget less that value, and Flol
 *  fixes it at no points cost: over the cap, then below zero, each sale for the cheapest pick of its
 *  role within the cap (spec/03). A Captain sold passes the armband to whoever starts in his slot, as
 *  a manager's sale does (spec/04). Its picks are stored for `current`, each bought at the split's
 *  price. Returns how many teams were kept; none at any other deadline. */
export async function keepSplitTeams(ctx: MutationCtx, current: Doc<"gameweeks">): Promise<number> {
  const before = await findGameweek(ctx, current.season, current.number - 1);
  if (before === null || before.split === current.split) return 0;
  const season = (await ctx.db.get(current.season))!;
  const { prices, roster } = await marketAt(ctx, season._id, current.number);
  const pool = [...roster.values()];
  const rules = weekRules(season, current);
  const { budget } = settingsOf(season, current).settings;
  const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season._id)).collect();
  let kept = 0;
  for (const entry of entries) {
    const stored = await storedWeek(ctx, entry._id, current.number);
    if (stored === null || stored.savedFor >= current.number) continue;
    const squad = onRoster(stored.squad, roster);
    const bank = budget === null ? null : bankAtSplitStart(squad, prices, budget);
    // What the fix may spend: the bank with the stage's raise; nothing to sell for with no budget.
    const money = bank === null || rules.raise === null ? 0 : bank + rules.raise;
    const fix = fixSquadForSplit(squad, money, rules.squad.teamCap ?? Number.POSITIVE_INFINITY, pool, prices);
    const armband = passArmband({ squad, armband: { captain: stored.armband.captain }, buyPrices: stored.buyPrices }, fix.squad);
    const buyPrices = new Map(allPicks(fix.squad).map((pick) => [pickKey(pick), requirePrice(pick, prices)]));
    await writeWeek(ctx, entry._id, current.number, { squad: fix.squad, armband, buyPrices });
    await ctx.db.patch(entry._id, { bank: bank === null ? null : bank + fix.bank - money });
    kept++;
  }
  return kept;
}
