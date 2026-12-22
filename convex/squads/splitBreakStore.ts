// Split 2 is a reset (spec/03, Between the splits; Craig, 10 Dec 2026): in its window every manager
// picks a team again from an empty pitch, with the split's budget at its prices, as in the season's
// first week. One who saves none by its first deadline keeps his Split 1 team at Split 2's prices, and
// Flol fixes it there and then (splitBreak.ts), the price move's deadline job running it.
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { findGameweek, gameweekOf } from "../gameweeks/gameweek";
import { firstCaptain } from "../signIn/signUp";
import { marketAt, settingsOf } from "../world/season";
import { buyPricesAt } from "./budget";
import { allPicks, onRoster, squadArg, squadProblems, type Squad } from "./squad";
import { bankAtSplitStart, fixSquadForSplit } from "./splitBreak";
import { passArmband, storedWeek, weekRules, writeWeek } from "./storedWeek";
import { openWeek, refuseOnMarket, refuseWeek, requireAccount, weekArgs, type Saver, type WeekArgs } from "./weekStore";

/** Save a later split's first team, on its empty pitch (spec/03): nine picks within the squad's rules
 *  and the split's budget at its prices, the priciest starting player Captain, as at sign-up
 *  (spec/09). Refused before the window opens and once a team is saved for the split, whose changes
 *  are transfers then. Returns the bank and the Captain. */
export const saveSplitTeam = internalMutation({
  args: { ...weekArgs, squad: squadArg },
  handler: async (ctx, args) => saveSplitTeamFor(ctx, await requireAccount(ctx, args, "transfers"), args),
});

/** `saveSplitTeam` for `saver`. */
export async function saveSplitTeamFor(ctx: MutationCtx, saver: Saver, args: WeekArgs & { squad: Squad }) {
  // Its window is checked as the week opens.
  const { season, entry, gameweek, prices, roster } = await openWeek(ctx, saver, args, true);
  const picks = allPicks(args.squad);
  refuseOnMarket(picks, prices, roster);
  const rules = weekRules(season, gameweek);
  const problems = squadProblems(args.squad, rules.squad);
  if (problems.length > 0) throw refuseWeek({ rule: "squad", problems });
  const { budget } = settingsOf(season, gameweek).settings;
  const bank = budget === null ? null : bankAtSplitStart(args.squad, prices, budget);
  if (bank !== null && rules.raise !== null && bank + rules.raise < 0) throw refuseWeek({ rule: "overBudget", bank });

  const captain = firstCaptain(args.squad, prices);
  await writeWeek(ctx, entry._id, gameweek.number, { squad: args.squad, armband: { captain }, buyPrices: buyPricesAt(args.squad, prices) });
  await ctx.db.patch(entry._id, { bank });
  return { bank, captain };
}

/** At a later split's first deadline, `gameweek`'s, each entry on the page that saved no team for the
 *  split keeps its Split 1 team at the split's prices, its bank the split's budget less that value, and Flol
 *  fixes it at no points cost: over the cap, then below zero, each sale for the cheapest pick of its
 *  role within the cap (spec/03). A Captain sold passes the armband to whoever starts in his slot, as
 *  a manager's sale does (spec/04). Its picks are stored for `gameweek`, each bought at the split's
 *  price, so a page run again leaves it alone. Returns how many teams were kept; none at any other
 *  deadline. Run by the price move once the deadline has passed (priceMoveStore.ts). */
export const keepSplitTeams = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { season: seasonId, gameweek, paginationOpts }) => {
    const current = await gameweekOf(ctx, seasonId, gameweek);
    const before = await findGameweek(ctx, seasonId, gameweek - 1);
    if (before === null || before.split === current.split) return { kept: 0, continueCursor: "", isDone: true };
    const season = (await ctx.db.get(current.season))!;
    const { prices, roster } = await marketAt(ctx, season._id, current.number);
    const pool = [...roster.values()];
    const rules = weekRules(season, current);
    const { budget } = settingsOf(season, current).settings;
    const entries = await ctx.db.query("entries").withIndex("by_season", (q) => q.eq("season", season._id)).paginate(paginationOpts);
    let kept = 0;
    for (const entry of entries.page) {
      const stored = await storedWeek(ctx, entry._id, current.number);
      if (stored === null || stored.savedFor >= current.number) continue;
      const squad = onRoster(stored.squad, roster);
      const bank = budget === null ? null : bankAtSplitStart(squad, prices, budget);
      // What the fix may spend: the bank with the stage's raise; nothing to sell for with no budget.
      const money = bank === null || rules.raise === null ? 0 : bank + rules.raise;
      const fix = fixSquadForSplit(squad, money, rules.squad.teamCap ?? Number.POSITIVE_INFINITY, pool, prices);
      const armband = passArmband({ squad, armband: { captain: stored.armband.captain }, buyPrices: stored.buyPrices }, fix.squad);
      await writeWeek(ctx, entry._id, current.number, { squad: fix.squad, armband, buyPrices: buyPricesAt(fix.squad, prices) });
      await ctx.db.patch(entry._id, { bank: bank === null ? null : bank + fix.bank - money });
      kept++;
    }
    return { kept, continueCursor: entries.continueCursor, isDone: entries.isDone };
  },
});
