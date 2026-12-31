// Test managers at each deadline (spec/10, The road to launch, step 1; spec/15, Test managers): once
// the gameweek they pick for has opened, its prices moved, each test manager makes his week through
// the saves a manager's Transfers and Pick Team make (convex/squads/weekStore.ts), so no rule is
// skipped: his transfers with the odd −6, then a buff now and then, then his lineup and Captain. His
// decisions are his style's (testManagers.ts), seeded by his number and the gameweek. A save the rules
// refuse raises an admin alert, never a silent gap, saying what of his week was saved before it, and
// the rest carry on; so does an error no rule raised, with nothing of his week saved (#1174). One testing an edge (spec/15, Test managers) plays it too: gone quiet makes no week
// from `EDGES.quietFrom`, and the rest are testManagerEdges.ts's. Every one, gone quiet too, accepts the
// follow requests waiting for him (#1215).
import { ConvexError, v, type Infer } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { seeded } from "../../shared/seeded";
import { errorText } from "../helpers";
import { sum } from "../../shared/sum";
import { deadlinePassed, openGameweek } from "../gameweeks/gameweek";
import { bookNext, pressArg } from "../gameweeks/entryGameweeks";
import { gameweekSeriesPoints } from "../gameweeks/pointsStore";
import { isLimitless } from "../squads/buffs";
import { saveSplitTeamFor } from "../squads/splitBreakStore";
import { buffPlaysOf, buffRules, storedWeek, teamFrom, transfersAt, transferWeek } from "../squads/storedWeek";
import { weekBudget, weekRules } from "../squads/weekRules";
import { onRoster } from "../squads/squad";
import { transfersOpen } from "../squads/transfers";
import { confirmTransfersFor, playBuffFor, saveLineupFor } from "../squads/weekStore";
import { settledGameweeksOf, type SettledGameweek, withSettings } from "../world/gameweekSettings";
import { requireSeasonById } from "../world/season";
import { marketAt } from "../world/markets";
import { keyNow, renamedKeysAt } from "../world/splitHandle";
import { teamCodesOf } from "../world/teams";
import type { NewAlert } from "./alertKinds";
import { raiseAlerts } from "./alerts";
import { now } from "./clock";
import { acceptRequests, beSocial, breakRules, EDGES, lateAt } from "./testManagerEdges";
import { edgeOf, testManagerNumber } from "./testManagerRoll";
import { twinSeeds } from "./testManagerLeagueStore";
import { testManagersIn } from "./testManagerStore";
import { overBudgetTransfer, testManagerWeek, type TestManagerEdge, type TestManagerHabits } from "./testManagers";
import testManagerData from "../../data/testManagers.json";

const HABITS: TestManagerHabits = testManagerData.habits;

/** Test managers per run: each of a manager's saves reads the season's prices and gameweeks again, and
 *  the first page reads the form weeks' games too, so ten stays inside a mutation's read limits late in
 *  a season, where 25 didn't. */
const PAGE = 10;

/** Seeds a week's rolls apart from his sign-up's (`seeded(n + 1)`) and from his other weeks'. */
const WEEK_SEED = 1_000;

const formArg = v.array(v.object({ key: v.string(), points: v.number() }));

/**
 * The season's test managers make their week for the gameweek open now, a page at a time from
 * `cursor`, each page its own run, once a gameweek however many presses fall before its deadline.
 * Nothing when no gameweek is open, its transfers haven't opened yet (between the splits) or it has
 * been made already: a later press, or on a real site the deadline job (priceMoveStore.ts), makes it once they open. A twin
 * makes his source's choices (testManagerLeagues.ts). The last page books the private leagues' set cases due
 * (testManagerLeagueStore.ts), then what is left of the press (`then`); a run with nothing to make books what is left.
 */
export const playTestManagers = internalMutation({
  args: { season: v.id("seasons"), cursor: v.optional(v.string()), gameweek: v.optional(v.number()), form: v.optional(formArg), then: v.optional(pressArg) },
  handler: async (ctx, args): Promise<{ made: number; gameweek: number | null }> => {
    const { then } = args;
    const at = await now(ctx);
    const { season, competition } = await requireSeasonById(ctx, args.season, "playTestManagers");
    const gameweeks = await settledGameweeksOf(ctx, season);
    const zone = competition.timeZone;
    const gameweek = args.gameweek === undefined ? await gameweekToMake(ctx, season, gameweeks, at, zone) : gameweeks.find((one) => one.number === args.gameweek);
    if (gameweek === undefined || deadlinePassed(gameweek.deadline, at)) {
      if (then !== undefined) await bookNext(ctx, args.season, then);
      return { made: 0, gameweek: null };
    }
    if (args.cursor === undefined) await ctx.db.insert("testManagerWeeks", { season: season._id, gameweek: gameweek.number });

    const codes = await teamCodesOf(ctx, competition.name);
    const form = args.form ?? (await formBefore(ctx, season, gameweeks, gameweek, codes));
    const page = await ctx.db
      .query("entries")
      .withIndex("by_season", (q) => q.eq("season", season._id))
      .paginate({ cursor: args.cursor ?? null, numItems: PAGE });
    const twins = await twinSeeds(ctx, season._id);
    let made = 0;
    const alerts: NewAlert[] = [];
    for (const entry of page.page) {
      const manager = (await ctx.db.get(entry.manager))!;
      // A test manager picked his first gameweek's squad as he signed up.
      if (manager.testStyle === undefined || entry.firstGameweek >= gameweek.number) continue;
      // A twin makes his source's choices, his edge too, so the two stay tied.
      const seed = twins.get(manager.account) ?? testManagerNumber(manager.account);
      const quiet = edgeOf(seed, EDGES.cycle) === "goneQuiet" && gameweek.number >= EDGES.quietFrom;
      const refused = (why: string): NewAlert => ({ kind: "testManagerRefused", message: `${manager.name}'s gameweek ${gameweek.number} was refused: ${why}`, names: [manager.account], season: season._id });
      // His week in a run of its own: an error no rule raised undoes his saves only, and the rest carry on (#1174).
      try {
        // Gone quiet, he saves no week, but still accepts the requests waiting for him (#1215).
        if (quiet) {
          alerts.push(...(await ctx.runMutation(internal.admin.testManagerDeadline.acceptTestManagerRequests, { entry: entry._id, gameweek: gameweek.number })));
          continue;
        }
        const week = await ctx.runMutation(internal.admin.testManagerDeadline.makeTestManagerWeek, { entry: entry._id, at, gameweek: gameweek.number, seed, favourite: codes.get(entry.favouriteTeam), form });
        alerts.push(...week.alerts);
        if (week.refused === null) made++;
        else alerts.push(refused(week.refused));
      } catch (error) {
        alerts.push(refused(`${errorText(error)} (nothing saved)`));
      }
    }
    await raiseAlerts(ctx, alerts, competition);
    if (!page.isDone) {
      await ctx.scheduler.runAfter(0, internal.admin.testManagerDeadline.playTestManagers, { season: season._id, cursor: page.continueCursor, gameweek: gameweek.number, form, then });
    } else await ctx.scheduler.runAfter(0, internal.admin.testManagerLeagueStore.playTestManagerLeagues, { season: season._id, gameweek: gameweek.number, then });
    return { made, gameweek: gameweek.number };
  },
});

/** Whether the real site's deadline job should book `playTestManagers` for a season: it has test managers,
 *  and a gameweek is open to make whose transfers have opened. A season with none reads one row. */
export async function testManagersDue(ctx: QueryCtx, seasonId: Id<"seasons">, gameweeks: readonly Doc<"gameweeks">[], at: number): Promise<boolean> {
  if (!(await testManagersIn(ctx, seasonId))) return false;
  const { season, competition } = await requireSeasonById(ctx, seasonId, "testManagersDue");
  return (await gameweekToMake(ctx, season, gameweeks, at, competition.timeZone)) !== undefined;
}

/** The gameweek open now whose transfers have opened, with its settings, unless its test managers have made it
 *  already. Its settings are read only while it is unmade, as the deadline job asks each minute (#888). */
async function gameweekToMake(ctx: QueryCtx, season: Doc<"seasons">, gameweeks: readonly Doc<"gameweeks">[], at: number, zone: string) {
  const row = openGameweek(gameweeks, at);
  if (row === undefined) return undefined;
  const made = await ctx.db.query("testManagerWeeks").withIndex("by_gameweek", (q) => q.eq("season", season._id).eq("gameweek", row.number)).first();
  if (made !== null) return undefined;
  const open = await withSettings(ctx, season, row);
  // Every entry's window opens together: only whether it is unlimited differs.
  return transfersOpen(transferWeek(gameweeks, open, null, zone), at) ? open : undefined;
}

/** Each pick's points over the season's form weeks before `gameweek` (spec/02, Price moves), by `pickKey`: a renamed
 *  player's weeks under his old handle are his (#1241). */
async function formBefore(ctx: QueryCtx, season: Doc<"seasons">, gameweeks: readonly SettledGameweek[], gameweek: SettledGameweek, codes: ReadonlyMap<Id<"teams">, string>) {
  const { formWeeks } = gameweek.runsUnder.settings.prices;
  const renamed = await renamedKeysAt(ctx, season._id, gameweeks, gameweek.number);
  const points = new Map<string, number>();
  for (let week = gameweek.number - 1; week >= Math.max(1, gameweek.number - formWeeks); week--) {
    for (const [held, series] of await gameweekSeriesPoints(ctx, season, codes, week)) {
      const key = keyNow(renamed, held);
      points.set(key, (points.get(key) ?? 0) + sum(series));
    }
  }
  return [...points].map(([key, total]) => ({ key, points: total }));
}

/** Now, the season, its competition, its zone and gameweeks, and the gameweek being made. */
interface SeasonAt {
  at: number;
  season: Doc<"seasons">;
  competition: Doc<"competitions">;
  zone: string;
  gameweeks: SettledGameweek[];
  gameweek: SettledGameweek;
}

/** What every test manager's week is picked from: the stage's rules, the picks on offer, their prices and form. */
async function weekOf(ctx: QueryCtx, at: SeasonAt, form: Infer<typeof formArg>) {
  const { season, gameweek } = at;
  const { prices, roster } = await marketAt(ctx, season._id, gameweek.number);
  const { settings } = gameweek.runsUnder;
  const { squad, raise } = weekRules(gameweek);
  return {
    ...at,
    squadSettings: squad,
    // A whole new squad costs up to the stage's budget, and transfers spend the bank plus its raise (spec/10).
    budget: weekBudget(gameweek),
    raise,
    autoFillGap: settings.autoFillGap,
    roster,
    pool: [...roster.values()],
    prices,
    form: new Map(form.map(({ key, points }) => [key, points])),
  };
}

type Week = Awaited<ReturnType<typeof weekOf>>;

/** One test manager's week for `gameweek`, in a run of its own inside `playTestManagers`' page: why a save
 *  was refused (null when none was), and his edge's alerts to raise. */
export const makeTestManagerWeek = internalMutation({
  args: { entry: v.id("entries"), at: v.number(), gameweek: v.number(), seed: v.number(), favourite: v.optional(v.string()), form: formArg },
  handler: async (ctx, { entry: entryId, at, gameweek: number, seed, favourite, form }): Promise<{ refused: string | null; alerts: NewAlert[] }> => {
    const entry = (await ctx.db.get(entryId))!;
    const manager = (await ctx.db.get(entry.manager))!;
    const { season, competition } = await requireSeasonById(ctx, entry.season, "makeTestManagerWeek");
    const gameweeks = await settledGameweeksOf(ctx, season);
    const gameweek = gameweeks.find((one) => one.number === number)!;
    const week = await weekOf(ctx, { at, season, competition, zone: competition.timeZone, gameweeks, gameweek }, form);
    const alerts: NewAlert[] = [];
    const refused = await makeWeek(ctx, { entry, manager, seed, edge: edgeOf(seed, EDGES.cycle), favourite, week }, alerts);
    return { refused, alerts };
  },
});

/** A gone-quiet test manager's week, in a run of its own: no saves, only the requests waiting for him
 *  accepted (#1215). Returns the alerts to raise. */
export const acceptTestManagerRequests = internalMutation({
  args: { entry: v.id("entries"), gameweek: v.number() },
  handler: async (ctx, { entry: entryId, gameweek }): Promise<NewAlert[]> => {
    const entry = (await ctx.db.get(entryId))!;
    const manager = (await ctx.db.get(entry.manager))!;
    return acceptRequests(ctx, manager, gameweek, entry.season);
  },
});

/** One test manager's week, saved: null when every save went through, else why one was refused. His
 *  edge's own alerts go on `alerts`. */
async function makeWeek(
  ctx: MutationCtx,
  { entry, manager, seed, edge, favourite, week }: { entry: Doc<"entries">; manager: Doc<"managers">; seed: number; edge: TestManagerEdge | undefined; favourite: string | undefined; week: Week },
  alerts: NewAlert[],
): Promise<string | null> {
  const { at, season, competition, zone, gameweeks, gameweek } = week;
  const stored = await storedWeek(ctx, entry._id, gameweeks, gameweek.number);
  const window = transferWeek(gameweeks, gameweek, await teamFrom(ctx, entry._id, gameweeks, gameweek.number), zone);
  const buffs = buffRules(season, gameweeks, gameweek, await buffPlaysOf(ctx, entry._id), window);
  const { free } = await transfersAt(ctx, gameweeks, entry, gameweek.number, zone);
  // No team in a new split: he picks a whole one, as he did signing up (spec/03). Each pick on
  // the team the roster lists him with now, as a manager's own saves read him.
  const squad = stored && onRoster(stored.squad, week.roster);
  const buyPrices = stored?.buyPrices ?? new Map();
  const decisions = testManagerWeek(
    { style: manager.testStyle!, teamId: favourite, edge },
    // His week spends the bank plus the stage's raise, as Transfers lets a manager (spec/10).
    { squad, bank: (entry.bank ?? 0) + (week.raise ?? 0), buyPrices, free, buffPlays: buffs.plays },
    { ...week, budget: entry.bank === null ? null : week.budget, gameweek: buffs.gameweek, buffs: buffs.buffs },
    HABITS,
    seeded((seed + 1) * WEEK_SEED + gameweek.number),
  );
  // The edges' own rolls, apart from his week's.
  const edgeRandom = seeded(-((seed + 1) * WEEK_SEED + gameweek.number));

  const saver = { account: manager.account, at: edge === "latePanicker" ? lateAt(at, gameweek.deadline, edgeRandom) : at, season, competition };
  const saving = { gameweek: gameweek.number };
  if (edge === "ruleBreaker") {
    const overBudget = squad && overBudgetTransfer(squad, entry.bank, buyPrices, week, week.raise);
    const lineup = { squad: decisions.squad, ...decisions.armband };
    alerts.push(...(await breakRules(ctx, { saver, name: manager.name ?? manager.account, gameweek: gameweek.number, deadline: gameweek.deadline, lineup, overBudget })));
  }
  alerts.push(...(await acceptRequests(ctx, manager, gameweek.number, season._id)));
  if (edge === "social") alerts.push(...(await beSocial(ctx, { sender: { manager, entry }, seed, gameweek: gameweek.number, found: { season, competition }, random: edgeRandom })));
  // Each save stands on its own, as a manager's do: a refused one leaves the earlier ones saved, and the alert says which.
  const saved: string[] = [];
  const play = async () => {
    if (decisions.buffId === null) return;
    await playBuffFor(ctx, saver, { ...saving, buff: decisions.buffId });
    saved.push("buff");
  };
  // Limitless comes before its transfers, which only it allows.
  const buffFirst = isLimitless(buffs.buffs.find((buff) => buff.id === decisions.buffId));
  try {
    if (buffFirst) await play();
    if (stored === null) {
      await saveSplitTeamFor(ctx, saver, { ...saving, squad: decisions.squad });
      saved.push("team");
    } else if (decisions.transfers.length > 0) {
      await confirmTransfersFor(ctx, saver, { ...saving, transfers: decisions.transfers });
      saved.push("transfers");
    }
    if (!buffFirst) await play();
    await saveLineupFor(ctx, saver, { ...saving, squad: decisions.squad, ...decisions.armband });
    return null;
  } catch (error) {
    if (!(error instanceof ConvexError)) throw error;
    const kept = saved.length === 0 ? "nothing saved" : `week partly saved: ${saved.join(" and ")} kept`;
    return `${JSON.stringify(error.data)} (${kept})`;
  }
}
