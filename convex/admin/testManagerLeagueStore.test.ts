import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import testManagerData from "../../data/testManagers.json";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { gameweeksOf } from "../gameweeks/gameweek";
import { storedWeek } from "../squads/storedWeek";
import { LCK_2027 } from "../world/season";
import { MS_PER_HOUR } from "../../shared/time";
import { SIM_SETTING } from "./clock";
import { testManagerAccount } from "./testManagerRoll";
import { add, world, type World } from "./testManagerStore.setup";

/** Whether a removed manager's next code is let in, as a broken ban would. */
const letBackIn = vi.hoisted(() => ({ on: false }));
vi.mock("../leagues/privateLeagues", async (actual) => {
  const real = await actual<typeof import("../leagues/privateLeagues")>();
  const joinPrivateLeagueFor: typeof real.joinPrivateLeagueFor = async (ctx, acting, code) => {
    const result = await real.joinPrivateLeagueFor(ctx, acting, code);
    return letBackIn.on && "wrong" in result && result.wrong.rule === "removed" ? { joined: (await ctx.db.query("leagues").withIndex("by_code", (q) => q.eq("code", code)).unique())!._id } : result;
  };
  return { ...real, joinPrivateLeagueFor };
});

const { lateJoinGameweek, removeGameweek } = testManagerData.leagues.cases;
const deadlineOf = (gameweek: number) => Date.parse(LCK_2027.gameweeks.find((one) => one.number === gameweek)!.deadline);
/** Twelve test managers make one league, of all twelve, which holds every set case. */
const MANAGERS = 12;

async function signedUp() {
  const t = await world();
  await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(1) - MS_PER_HOUR });
  await add(t, MANAGERS);
  await t.finishAllScheduledFunctions(vi.runAllTimers);
  const season = await t.run(async (ctx) => (await ctx.db.query("seasons").first())!._id);
  return { t, season };
}

/** Test managers make `gameweek`, an hour before its deadline, and its leagues' set cases. */
async function playTo(t: World, season: Id<"seasons">, gameweek: number) {
  await t.mutation(internal.admin.clock.startSimClock, { at: deadlineOf(gameweek) - MS_PER_HOUR });
  await t.mutation(internal.admin.testManagerDeadline.playTestManagers, { season });
  await t.finishAllScheduledFunctions(vi.runAllTimers);
}

/** The league, its stored cases, its members' accounts, and the alerts raised. */
const leagueNow = (t: World) =>
  t.run(async (ctx) => {
    const row = (await ctx.db.query("testManagerLeagues").unique())!;
    const league = (await ctx.db.get(row.league))!;
    const memberships = await ctx.db.query("leagueEntries").withIndex("by_league", (q) => q.eq("league", row.league)).collect();
    const accounts = await Promise.all(memberships.map(async ({ entry }) => (await ctx.db.get((await ctx.db.get(entry))!.manager))!.account));
    const alerts = await ctx.db.query("alerts").collect();
    return { row, league, accounts, alerts: alerts.map(({ kind, names }) => ({ kind, names })) };
  });

/** A test manager's stored week for `gameweek`, and his bank and transfers. */
const weekOf = (t: World, n: number, gameweek: number) =>
  t.run(async (ctx) => {
    const manager = (await ctx.db.query("managers").withIndex("by_account", (q) => q.eq("account", testManagerAccount(n))).unique())!;
    const entry = (await ctx.db.query("entries").withIndex("by_manager", (q) => q.eq("manager", manager._id)).unique())!;
    const week = await storedWeek(ctx, entry._id, await gameweeksOf(ctx, entry.season), gameweek);
    const transfers = await ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry._id)).collect();
    return { squad: week!.squad, armband: week!.armband, favouriteTeam: entry.favouriteTeam, bank: entry.bank, transfers: transfers.length, style: manager.testStyle };
  });

describe("test managers' private leagues, made and played through the Leagues page's saves (spec/15, Leagues)", () => {
  beforeEach(() => {
    vi.stubEnv(SIM_SETTING, "true");
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    letBackIn.on = false;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("its maker makes it from gameweek 1 and its founders join; the late joiner waits", async () => {
    const { t } = await signedUp();
    const { row, league, accounts, alerts } = await leagueNow(t);
    expect(league).toMatchObject({ kind: "private", name: testManagerData.leagues.names[0], startGameweek: 1 });
    expect(row.maker).toBe(0);
    expect(accounts).toHaveLength(MANAGERS - 1);
    expect(accounts).not.toContain(testManagerAccount(row.lateJoiner!));
    expect(accounts).toContain(testManagerAccount(row.removed!));
    expect(alerts).toEqual([]);
  }, 60_000);

  test("the maker removes his member, who can't get back in; the late joiner joins; neither raises an alert", async () => {
    const { t, season } = await signedUp();
    const { row } = await leagueNow(t);
    const removed = testManagerAccount(row.removed!);
    const late = testManagerAccount(row.lateJoiner!);
    for (let gameweek = 2; gameweek < removeGameweek; gameweek++) await playTo(t, season, gameweek);
    expect((await leagueNow(t)).accounts).toContain(removed);

    await playTo(t, season, removeGameweek);
    const afterRemoval = await leagueNow(t);
    expect(afterRemoval.accounts).not.toContain(removed);
    expect(afterRemoval.accounts).not.toContain(late);
    // He tried the code again: the ban refused it as a code no league has.
    expect(await t.run(async (ctx) => (await ctx.db.query("wrongCodes").withIndex("by_account", (q) => q.eq("account", removed)).collect()).length)).toBe(1);

    for (let gameweek = removeGameweek + 1; gameweek <= lateJoinGameweek; gameweek++) await playTo(t, season, gameweek);
    const afterJoin = await leagueNow(t);
    expect(afterJoin.accounts).toContain(late);
    expect(afterJoin.accounts).not.toContain(removed);
    expect(afterJoin.league).toMatchObject({ kind: "private", startGameweek: 1 });
    expect(afterJoin.alerts).toEqual([]);
  }, 120_000);

  test("a removed member let back in is an alert, never a silent gap", async () => {
    const { t, season } = await signedUp();
    const { row } = await leagueNow(t);
    letBackIn.on = true;
    for (let gameweek = 2; gameweek <= removeGameweek; gameweek++) await playTo(t, season, gameweek);
    expect((await leagueNow(t)).alerts).toEqual([{ kind: "removedRejoined", names: [testManagerAccount(row.removed!)] }]);
  }, 120_000);

  test("the twin signs up with his source's team and makes his every choice, so the two tie (spec/08, Tables)", async () => {
    const { t, season } = await signedUp();
    const { twin } = (await leagueNow(t)).row;
    const { source, copy } = twin!;
    expect(await weekOf(t, copy, 1)).toEqual(await weekOf(t, source, 1));
    const weeks = LCK_2027.gameweeks.slice(1).map((one) => one.number);
    for (const gameweek of weeks) {
      await playTo(t, season, gameweek);
      expect(await weekOf(t, copy, gameweek)).toEqual(await weekOf(t, source, gameweek));
    }
    // Not a squad nobody changed: they made their weeks.
    expect((await weekOf(t, copy, weeks.at(-1)!)).transfers).toBeGreaterThan(0);
  }, 120_000);
});
