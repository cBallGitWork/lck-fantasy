// Test managers' private leagues stored (spec/15, Leagues): made once a run's last test manager has
// signed up, a league a run, each by its maker and joined by its founders through the Leagues page's
// own saves (convex/leagues/privateLeagues.ts), so no rule is skipped. Then, as each gameweek is
// made, its late joiners join, and its makers remove a member, who tries the code again and must be
// refused (spec/08, Private leagues). A save the rules refuse raises an admin alert, never a silent gap.
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { bookNext, pressArg } from "../gameweeks/entryGameweeks";
import { gameweeksOf } from "../gameweeks/gameweek";
import type { Acting } from "../leagues/acting";
import { startGameweekChoices } from "../leagues/membership";
import { createPrivateLeagueFor, joinPrivateLeagueFor, removeFromPrivateLeagueFor } from "../leagues/privateLeagues";
import { entryIn, managerOf } from "../signIn/store";
import { requireSeason, requireSeasonById } from "../world/season";
import type { NewAlert } from "./alertKinds";
import { raiseAlerts } from "./alerts";
import { markPlaying, now } from "./clock";
import type { TestManagerLeague } from "./testManagerLeagues";
import { testManagerAccount } from "./testManagerRoll";
import { group, groupsOf, testManagerLeaguesOf } from "./testManagerStore";
import testManagerData from "../../data/testManagers.json";

const { lateJoinGameweek, removeGameweek } = testManagerData.leagues.cases;

/** Makes the run's next private league in `competitions`' first, from `index`, then books the next; the
 *  sim's keys wait until the last is made. */
export const makeTestManagerLeagues = internalMutation({
  args: { year: v.number(), plan: v.optional(v.string()), groups: v.optional(v.array(group)), competitions: v.array(v.string()), index: v.optional(v.number()) },
  handler: async (ctx, { year, plan, groups, competitions, index = 0 }): Promise<null> => {
    const [competition, ...rest] = competitions;
    if (competition === undefined) {
      await markPlaying(ctx, false);
      return null;
    }
    const league = testManagerLeaguesOf(groupsOf(plan, groups), competition)[index];
    if (league !== undefined) await makeLeague(ctx, await requireSeason(ctx, competition, year), league);
    const next = league === undefined ? { competitions: rest, index: 0 } : { competitions, index: index + 1 };
    await ctx.scheduler.runAfter(0, internal.admin.testManagerLeagueStore.makeTestManagerLeagues, { year, plan, groups, ...next });
    return null;
  },
});

/** The leagues' set cases due as `gameweek` is made: each late joiner joins, and each maker removes his
 *  member, who tries the code again. At the season's last gameweek, a case that never ran (a season
 *  without its gameweek, or that week never made) is an alert. Then what is left of the press (`then`). */
export const playTestManagerLeagues = internalMutation({
  args: { season: v.id("seasons"), gameweek: v.number(), then: v.optional(pressArg) },
  handler: async (ctx, { season: seasonId, gameweek, then }): Promise<null> => {
    const { season, competition } = await requireSeasonById(ctx, seasonId, "playTestManagerLeagues");
    const alerts: NewAlert[] = [];
    const last = Math.max(...(await gameweeksOf(ctx, seasonId)).map(({ number }) => number));
    for (const row of await leagueRowsOf(ctx, seasonId)) {
      const league = await ctx.db.get(row.league);
      if (league === null || league.kind !== "private") throw new Error(`Test managers' league ${row.league} is gone.`);
      if (gameweek === lateJoinGameweek && row.lateJoiner !== undefined) {
        const late = await testManager(ctx, row.lateJoiner, season, competition);
        await tryAs(alerts, late, `late join of ${league.name}`, () => joinAs(ctx, late, league.code));
      }
      if (gameweek === removeGameweek && row.removed !== undefined) {
        const maker = await testManager(ctx, row.maker, season, competition);
        const removed = await testManager(ctx, row.removed, season, competition);
        const out = await tryAs(alerts, maker, `removal from ${league.name}`, async () => {
          await removeFromPrivateLeagueFor(ctx, maker.acting, league._id, removed.acting.entry._id);
          return true;
        });
        const back = out === null ? null : await tryAs(alerts, removed, `try back into ${league.name}`, () => joinPrivateLeagueFor(ctx, removed.acting, league.code));
        if (back !== null && "joined" in back) {
          alerts.push({ kind: "removedRejoined", message: `${removed.name} rejoined ${league.name} after its maker removed them.`, names: [removed.acting.account], season: seasonId });
        }
      }
      if (gameweek === last) alerts.push(...(await missedCases(ctx, row, league, season, competition)));
    }
    await raiseAlerts(ctx, alerts, competition);
    if (then !== undefined) await bookNext(ctx, seasonId, then);
    return null;
  },
});

/** Each twin's source by the twin's account, for his weeks to follow his source's (testManagerDeadline.ts). */
export async function twinSeeds(ctx: QueryCtx, season: Id<"seasons">): Promise<Map<string, number>> {
  const rows = await leagueRowsOf(ctx, season);
  return new Map(rows.flatMap(({ twin }) => (twin === undefined ? [] : [[testManagerAccount(twin.copy), twin.source] as const])));
}

const leagueRowsOf = (ctx: QueryCtx, season: Id<"seasons">) =>
  ctx.db.query("testManagerLeagues").withIndex("by_season", (q) => q.eq("season", season)).collect();

/** A test manager as a league action needs him: his entry in the season, and his name for an alert. */
interface ActingTestManager {
  acting: Acting;
  name: string;
}

/** One league made by its maker, counting from the gameweek open now, and joined by its founders:
 *  none when the season already holds his, so a second load makes no league twice while one that
 *  stopped part-way makes the rest. A league and its row are stored in one step, so a row means the
 *  whole league. Matched by maker, not name: names repeat in turn, while a maker makes only one. */
async function makeLeague(ctx: MutationCtx, { season, competition }: { season: Doc<"seasons">; competition: Doc<"competitions"> }, league: TestManagerLeague) {
  const held = await ctx.db.query("testManagerLeagues").withIndex("by_maker", (q) => q.eq("season", season._id).eq("maker", league.maker)).first();
  if (held !== null) return;
  const alerts: NewAlert[] = [];
  const [start] = startGameweekChoices(await gameweeksOf(ctx, season._id), await now(ctx));
  if (start === undefined) throw new Error(`Every ${competition.name} ${season.year} deadline has passed: test managers can't make leagues.`);
  const maker = await testManager(ctx, league.maker, season, competition);
  const made = await tryAs(alerts, maker, `league ${league.name}`, () => createPrivateLeagueFor(ctx, maker.acting, { name: league.name, startGameweek: start.number }));
  if (made !== null) {
    for (const n of league.founders.filter((founder) => founder !== league.maker)) {
      const founder = await testManager(ctx, n, season, competition);
      await tryAs(alerts, founder, `join of ${league.name}`, () => joinAs(ctx, founder, made.code));
    }
    const { maker: makerNumber, lateJoiner, removed, twin } = league;
    await ctx.db.insert("testManagerLeagues", { season: season._id, league: made.league, maker: makerNumber, lateJoiner, removed, twin });
  }
  await raiseAlerts(ctx, alerts, competition);
}

/** An alert for each of `row`'s set cases the league doesn't show as run: the late joiner not in it, or
 *  the removed member never removed. */
async function missedCases(ctx: QueryCtx, row: Doc<"testManagerLeagues">, league: { _id: Id<"leagues">; name: string }, season: Doc<"seasons">, competition: Doc<"competitions">): Promise<NewAlert[]> {
  const isIn = async (table: "leagueEntries" | "leagueRemovals", n: number) => {
    const { acting } = await testManager(ctx, n, season, competition);
    const found = await ctx.db.query(table).withIndex("by_league", (q) => q.eq("league", league._id).eq("entry", acting.entry._id)).first();
    return found !== null;
  };
  const missed: { n: number; what: string }[] = [];
  if (row.lateJoiner !== undefined && !(await isIn("leagueEntries", row.lateJoiner))) missed.push({ n: row.lateJoiner, what: `late join (gameweek ${lateJoinGameweek})` });
  if (row.removed !== undefined && !(await isIn("leagueRemovals", row.removed))) missed.push({ n: row.removed, what: `removal (gameweek ${removeGameweek})` });
  return missed.map(({ n, what }) => ({ kind: "leagueCaseMissed", message: `${league.name}'s ${what} never ran.`, names: [testManagerAccount(n)], season: season._id }));
}

async function testManager(ctx: QueryCtx, n: number, season: Doc<"seasons">, competition: Doc<"competitions">): Promise<ActingTestManager> {
  const account = testManagerAccount(n);
  const manager = await managerOf(ctx, account);
  const entry = await entryIn(ctx, manager, season._id);
  if (manager === null || entry === null) throw new Error(`Test manager ${n} has no ${competition.name} ${season.year} team.`);
  return { acting: { account, entry, season, competition }, name: manager.name ?? account };
}

/** Joins by the code, as a manager typing it does: a code that joins nothing is refused like a rule. */
async function joinAs(ctx: MutationCtx, { acting }: ActingTestManager, code: string) {
  const result = await joinPrivateLeagueFor(ctx, acting, code);
  if ("wrong" in result) throw new ConvexError(result.wrong);
  return result;
}

/** `run`'s result, or null with an alert when the rules refuse it, as a manager's page would show. */
async function tryAs<T>(alerts: NewAlert[], { acting, name }: ActingTestManager, what: string, run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof ConvexError)) throw error;
    alerts.push({ kind: "testManagerRefused", message: `${name}'s ${what} was refused: ${JSON.stringify(error.data)}`, names: [acting.account], season: acting.season._id });
    return null;
  }
}
