// The playoffs pop-up's half on the server (spec/12, The playoffs pop-up): when a manager is due it, what it says, and
// that it is told once, on every device.
import type { WithoutSystemFields } from "convex/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import { WON_PER_M } from "../../shared/money";
import { api, internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { ACCOUNT, season as threeWeeks, SQUAD, store, world } from "../signIn/store.setup";
import type { SeasonFile } from "../world/season";
import { LCK, MADE_UP_2027, TWO_SPLITS } from "../world/season.fixture";
import { LCK_2026_SIM } from "../world/simSeason";
import { storeTeam } from "../world/teams.fixture";
import { patchGameweek } from "./gameweek.setup";
import { raisedStageOf, raiseOf } from "./raisedStage";
import { standing } from "./weekStanding";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));

type PricedPick = WithoutSystemFields<Doc<"transfers">>["out"];
type Stage = NonNullable<SeasonFile["stages"]>[number];
const { raisedStageFacts, raisedStageSeen } = api.gameweeks.homeFacts;

const REGULAR: Stage = { name: "Rounds 1-2", split: 1, teamCap: 2, budget: 100 * WON_PER_M, unlimitedTransfers: false };
const RAISED: Stage = { ...REGULAR, name: "Road to MSI", teamCap: 3, budget: 110 * WON_PER_M };
const TEAMS = ["HLE", "T1", "GEN", "KT"];

beforeEach(() => vi.unstubAllEnvs());

/** A season of `stages`, one gameweek each, the first open: its deadline a day on, the rest a week apart. */
const seasonOf = (stages: Stage[], more: Partial<SeasonFile> = {}): SeasonFile => {
  const file = threeWeeks([], Date.now() + MS_PER_DAY);
  return {
    ...file,
    stages: stages.filter((one, i) => stages.findIndex((other) => other.name === one.name && other.split === one.split) === i),
    gameweeks: stages.map(({ name, split }, i) => ({ number: i + 1, split, stage: name, deadline: new Date(Date.now() + MS_PER_DAY + i * 7 * MS_PER_DAY).toISOString(), state: "toCome" as const })),
    ...more,
  };
};

/** A world of `stages` with a manager who joined for its first week, and ways to play its weeks. */
async function joined(stages: Stage[] = [REGULAR, REGULAR, { ...RAISED, teams: TEAMS }, { ...RAISED, teams: TEAMS }], more: Partial<SeasonFile> = {}) {
  const w = await world(seasonOf(stages, more));
  await w.save();
  const { t, t1, seasonId } = w;
  const teams = await t.run(async (ctx) => [t1, await storeTeam(ctx, "GEN")]);
  /** Its deadline passed, over a week ago: every series of it is known. */
  const passed = (gameweek: number) => Date.now() - (stages.length + 1 - gameweek) * 8 * MS_PER_DAY;
  const lock = (gameweek: number) => patchGameweek(t, seasonId, gameweek, { deadline: passed(gameweek) });
  /** A week played, one series alone, and turned final as the server's own finish does it. */
  const finish = async (gameweek: number) => {
    await lock(gameweek);
    const at = passed(gameweek) + MS_PER_HOUR;
    await t.run((ctx) => ctx.db.insert("series", { forfeitAt: at, startedAt: at, teams, score: [2, 0], endedAt: at, settledStatsIn: true, waiting: [] }));
    const { counted } = await t.run(async (ctx) => standing(ctx, { season: seasonId, gameweek }));
    const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: seasonId, gameweek, cursor: null });
    await t.mutation(internal.gameweeks.finishWeek.endWeek, { season: seasonId, gameweek, counted, last: true, tally });
  };
  const due = async (account = ACCOUNT, names = LCK) => (await w.as(account).query(store.myTeam, names))?.raiseDue;
  const facts = (account = ACCOUNT, names = LCK) => w.as(account).query(raisedStageFacts, names);
  const close = (split = 1, account = ACCOUNT) => w.as(account).mutation(raisedStageSeen, { ...LCK, split });
  const entry = (account = ACCOUNT) =>
    t.run(async (ctx) => {
      const manager = (await ctx.db.query("managers").collect()).find((one) => one.account === account)!;
      return (await ctx.db.query("entries").collect()).find((one) => one.manager === manager._id)!;
    });
  return { ...w, lock, finish, due, facts, close, entry };
}

describe("the raised stage of a split (spec/10, Knockouts)", () => {
  const week = (number: number, stage: Stage, state: "toCome" | "final" = "toCome") => ({ number, split: stage.split, stage: stage.name, state });
  const PLAY_IN = { ...RAISED, name: "Play-In" };
  const PLAYOFFS = { ...RAISED, name: "Playoffs" };

  test("is the first whose budget or team cap is above the stage's before it, either one", () => {
    for (const stage of [{ ...RAISED, teamCap: 2 }, { ...RAISED, budget: REGULAR.budget }, { ...RAISED, budget: null }]) {
      expect(raiseOf({ stages: [REGULAR, stage] }, [week(1, REGULAR), week(2, stage)], 1)).toEqual({ stage, before: REGULAR, gameweek: 2 });
    }
  });

  test("the LCK Cup's is Play-In alone: its playoffs keep the same limits", () => {
    const stages = [REGULAR, PLAY_IN, PLAYOFFS];
    const weeks = (final: number) => stages.map((stage, i) => week(i + 1, stage, i < final ? "final" : "toCome"));
    expect(raisedStageOf({ stages }, weeks(0))).toBeUndefined();
    expect(raisedStageOf({ stages }, weeks(1))).toEqual({ split: 1, stage: "Play-In", gameweek: 2 });
    expect(raisedStageOf({ stages }, weeks(2))).toBeUndefined();
  });

  test("a split whose limits fall, or never move, has none; nor does a new split starting lower or higher", () => {
    const next = { ...RAISED, name: "Rounds 3-4", split: 2 };
    expect(raiseOf({ stages: [RAISED, { ...REGULAR, name: "Finals" }] }, [week(1, RAISED), week(2, { ...REGULAR, name: "Finals" })], 1)).toBeNull();
    expect(raisedStageOf({ stages: [REGULAR, next] }, [week(1, REGULAR, "final"), week(2, next)])).toBeUndefined();
  });
});

describe("who is due the pop-up", () => {
  test("nobody until the last regular gameweek is final, then a manager who joined before it", async () => {
    const { finish, lock, due, facts } = await joined();
    expect(await due()).toBe(false);
    await finish(1);
    await lock(2);
    // The stage's own week is the one to pick for, yet the last regular series isn't final.
    expect(await due()).toBe(false);
    expect(await facts()).toBeNull();
    await finish(2);
    expect(await due()).toBe(true);
    expect((await facts())!.stage).toBe("Road to MSI");
  });

  test("closed once, it is told on no device again, and closing it twice writes once", async () => {
    const { finish, due, facts, close, entry } = await joined();
    await finish(1);
    await finish(2);
    await close();
    expect(await due()).toBe(false);
    expect(await facts()).toBeNull();
    expect((await entry()).raisedSeen).toBe(1);
    await close();
    // A split that has no raised stage now is nothing to have seen.
    await close(2);
    expect((await entry()).raisedSeen).toBe(1);
  });

  test("a visit in the stage's later weeks still opens it, and none once the stage is over", async () => {
    const { finish, due, facts } = await joined();
    for (const week of [1, 2, 3]) await finish(week);
    expect(await due()).toBe(true);
    // Some of its teams may be out by now, so none are named.
    expect(await facts()).toMatchObject({ stage: "Road to MSI", teams: null });
    await finish(4);
    expect(await due()).toBe(false);
  });

  test("the next split's raised stage is told again", async () => {
    const second = [{ ...REGULAR, name: "Rounds 3-4", split: 2 }, { ...RAISED, name: "Playoffs", split: 2 }];
    const prices = [1, 3].map((fromGameweek) => ({ ...MADE_UP_2027.prices[0]!, fromGameweek }));
    const { finish, due, facts, close, t, seasonId } = await joined([REGULAR, RAISED, ...second], { splits: TWO_SPLITS, prices });
    await finish(1);
    await close();
    await finish(2);
    await finish(3);
    expect((await t.run((ctx) => ctx.db.get(seasonId)))!.raisedStage).toEqual({ split: 2, stage: "Playoffs", gameweek: 4 });
    expect(await due()).toBe(true);
    // Each split starts with a new team (spec/03): without one yet, there is nothing to spend more on.
    expect(await facts()).toBeNull();
  });

  test("not someone who joined for the raised stage, with no team, or signed out", async () => {
    const { finish, due, facts, save, t } = await joined();
    await finish(1);
    await finish(2);
    await save({ account: "late", squad: SQUAD });
    expect(await due("late")).toBe(false);
    expect(await facts("late")).toBeNull();
    expect(await due("nobody")).toBeUndefined();
    expect(await facts("nobody")).toBeNull();
    await expect(t.query(raisedStageFacts, LCK)).rejects.toThrow();
    await expect(t.mutation(raisedStageSeen, { ...LCK, split: 1 })).rejects.toThrow();
  });

  test("each region apart: the LCK's raised stage says nothing of the LEC's, and closing one leaves the other", async () => {
    const LEC = { competition: "LEC", year: LCK.year };
    const { t, as, finish, due, close } = await joined();
    const other = seasonOf([REGULAR, REGULAR, RAISED]);
    const lec = await t.mutation(internal.world.season.loadSeason, { data: { ...other, competition: { ...other.competition, name: LEC.competition } } });
    const g2 = await t.run((ctx) => storeTeam(ctx, "G2"));
    await as().mutation(store.saveSecondTeam, { ...LEC, squad: SQUAD, teamName: "Caps Lock", favouriteTeam: g2 });
    await finish(1);
    await finish(2);
    expect([await due(), await due(ACCOUNT, LEC)]).toEqual([true, false]);
    await t.run((ctx) => ctx.db.patch(lec, { raisedStage: { split: 1, stage: RAISED.name, gameweek: 3 } }));
    await close();
    expect([await due(), await due(ACCOUNT, LEC)]).toEqual([false, true]);
  });

  test("a stage whose weeks are stored only once the regular ones are final is due from that load", async () => {
    const stages = [REGULAR, REGULAR, RAISED];
    const { t, finish, due } = await joined(stages, { gameweeks: seasonOf(stages).gameweeks.slice(0, 2) });
    await finish(1);
    await finish(2);
    expect(await due()).toBe(false);
    await t.mutation(internal.world.season.loadSeason, { data: seasonOf(stages) });
    expect(await due()).toBe(true);
  });
});

describe("what it says", () => {
  const ready = async (stages?: Stage[], more?: Partial<SeasonFile>) => {
    const w = await joined(stages, more);
    await w.finish(1);
    await w.finish(2);
    return w;
  };

  test("the limits now and before, the teams by seed, the manager's own team, transfers, Remake and the deadline", async () => {
    const { facts, t, seasonId } = await ready();
    const deadline = (await t.run((ctx) => ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", seasonId).eq("number", 3)).unique()))!.deadline;
    expect(await facts()).toEqual({
      simNow: null,
      split: 1,
      stage: "Road to MSI",
      teams: TEAMS,
      favourite: "T1",
      budget: { now: 110 * WON_PER_M, was: 100 * WON_PER_M },
      teamCap: { now: 3, was: 2 },
      freeTransfers: expect.any(Number),
      remake: { name: "Remake", played: false },
      deadline,
    });
  });

  test("a stage with no list yet names no teams", async () => {
    expect((await (await ready([REGULAR, REGULAR, RAISED])).facts())!.teams).toBeNull();
  });

  test("Remake played earlier in the split says so; one from another split doesn't", async () => {
    const { t, entry, facts } = await ready();
    const { _id } = await entry();
    const play = await t.run((ctx) => ctx.db.insert("buffPlays", { entry: _id, gameweek: 2, buff: "Remake" }));
    expect((await facts())!.remake).toEqual({ name: "Remake", played: true });
    await t.run((ctx) => ctx.db.patch(play, { gameweek: 99 }));
    expect((await facts())!.remake).toEqual({ name: "Remake", played: false });
  });

  test("free transfers all used are 0, never fewer", async () => {
    const { t, entry, facts } = await ready();
    const { _id } = await entry();
    const { freeTransfers } = (await facts())!;
    expect(freeTransfers).toBeGreaterThan(0);
    await t.run(async (ctx) => {
      const [out, into] = SQUAD.bench.map(({ id, teamId, role }) => ({ handle: id, team: teamId, role })) as [PricedPick, PricedPick];
      for (let confirm = 1; confirm <= freeTransfers! + 1; confirm++) await ctx.db.insert("transfers", { entry: _id, gameweek: 3, confirm, out, in: into, outPrice: 0, inPrice: 0, outBuyPrice: 0 });
    });
    expect((await facts())!.freeTransfers).toBe(0);
  });
});

describe("the 2026 sim gives nothing away (docs/data-model.md)", () => {
  test("its two knockout stages name their teams in its file, and Schedule's read never does", async () => {
    const file = LCK_2026_SIM;
    expect(file.stages!.filter((one) => one.teams).map((one) => [one.name, one.teams!.length])).toEqual([["Road to MSI", 6], ["Playoffs", 8]]);
    const { as, finish, facts } = await joined();
    const read = async () => (await as().query(api.gameweeks.seasonSchedule.seasonSchedule, LCK))!;
    expect(JSON.stringify(await read())).not.toContain(JSON.stringify(TEAMS));
    await finish(1);
    expect(await facts()).toBeNull();
    expect(JSON.stringify(await read())).not.toContain(JSON.stringify(TEAMS));
  });
});

describe("a bad list of teams stops the load", () => {
  const withTeams = (teams: string[]) => ({ ...MADE_UP_2027, stages: MADE_UP_2027.stages!.map((one) => (one.name === "Play-In" ? { ...one, teams } : one)) });

  test.each([
    [[], "is empty"],
    [["T1", "G2"], "names G2, no team of the season's"],
    [["T1", "GEN", "T1"], "names T1 twice"],
  ])("%j: %s", async (teams, why) => {
    await expect(world(withTeams(teams))).rejects.toThrow(`split 1's Play-In ${why}`);
  });
});
