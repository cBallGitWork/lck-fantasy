import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { SIM_SETTING } from "../admin/clock";
import { OE_GAME_1 } from "../feeds/fixtures/oe.fixture";
import { onlyStagesStored, patchGameweek } from "../gameweeks/gameweek.setup";
import { BRO_SQUAD, fourTransfers, T1_SQUAD, world as played } from "../gameweeks/pointsStore.fixture";
import { signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";
import { KNOCKOUT_RAISE } from "../signIn/store.setup";
import { WON_PER_M } from "../../shared/money";
import { MS_PER_DAY } from "../../shared/time";

const { managerProfile, managerWeek, weekCheers } = api.profile.page;

afterEach(() => vi.unstubAllEnvs());

/** Ace, with four transfers for gameweek 2, and Bo; gameweeks 1 and 2 are past their deadlines, 3 isn't. A visitor asks. */
async function world() {
  const w = await played();
  const { t, season } = w;
  await patchGameweek(t, season, 3, { deadline: Date.now() + MS_PER_DAY });
  const ace = await w.entry("Ace", BRO_SQUAD);
  const bo = await w.entry("Bo", T1_SQUAD);
  for (const [name, entry] of [["Ace", ace], ["Bo", bo]] as const) await signedInAs(t, name).mutation(internal.leagues.store.enterAutoLeagues, { entry });
  await fourTransfers(t, ace, 2);
  const profile = (manager: string) => t.query(managerProfile, { ...LCK, manager });
  const week = (manager: string, gameweek: number) => t.query(managerWeek, { ...LCK, manager, gameweek });
  const store = (entry: Id<"entries">, gameweek: number, more: object) =>
    t.run((ctx) => ctx.db.insert("entryGameweeks", { season, entry, gameweek, points: 40, hitPoints: 0, state: "final", ...more }));
  return { ...w, ace, bo, profile, week, store };
}

describe("a manager's page (spec/12, Manager profile)", () => {
  test("anyone reads the team, its country and its leagues; a private one by its name, never its code", async () => {
    const { t, season, ace, profile } = await world();
    await t.run(async (ctx) => {
      const league = await ctx.db.insert("leagues", { season, kind: "private", name: "Office", code: "SECRET", maker: ace, startGameweek: 1 });
      await ctx.db.insert("leagueEntries", { league, entry: ace });
    });
    const read = (await profile(ace))!;
    const country = await t.run(async (ctx) => (await ctx.db.get((await ctx.db.get(ace))!.manager))!.country);
    expect(country).toBeTruthy();
    expect(read).toMatchObject({ entry: ace, team: "Ace", country });
    expect(read.leagues.map(({ kind }) => kind)).toEqual(["overall", "country", "team", "private"]);
    expect(read.leagues.at(-1)).toEqual({ id: expect.any(String), kind: "private", name: "Office" });
    expect(JSON.stringify(read)).not.toContain("SECRET");
  });

  test("History: each week past its deadline, newest first, with what was kept of it; a week with nothing kept has none", async () => {
    const { ace, profile, store } = await world();
    await store(ace, 1, { points: 52, teamValue: 90_000_000, rank: 7, weekRank: 3, rankMove: 2 });
    const [second, first] = (await profile(ace))!.weeks;
    expect(first).toMatchObject({ gameweek: 1, points: 52, rank: 7, weekRank: 3, move: 2, value: 90_000_000, transfers: 0, hit: 0, buff: null });
    expect(second).toMatchObject({ gameweek: 2, points: null, rank: null, weekRank: null, move: null, value: null, transfers: 4 });
    expect(second!.hit).toBeGreaterThan(0);
  });

  test("History: a knockout week's bank and value add its stage's ₩10m raise, as Transfers does; a regular week's don't (spec/10, Knockouts)", async () => {
    const { t, season, ace, profile, store } = await world();
    await store(ace, 1, { teamValue: 100 * WON_PER_M });
    const [secondBefore, regular] = (await profile(ace))!.weeks;
    // Ace spent the stage's raise: a bank of -₩6m at gameweek 1's deadline, measured against the season's ₩100m.
    const shift = -6 * WON_PER_M - regular!.bank!;
    await t.run(async (ctx) => {
      const row = (await ctx.db.get(season))!;
      await ctx.db.patch(ace, { bank: (await ctx.db.get(ace))!.bank! + shift });
      const stages = [...(row.stages ?? []), { name: "Playoffs", split: 1, teamCap: 3, budget: row.settings.budget! + KNOCKOUT_RAISE, unlimitedTransfers: false }];
      await ctx.db.patch(season, { stages });
      for (const kept of await ctx.db.query("gameweekSettings").collect()) await ctx.db.patch(kept._id, { stages });
      const first = (await ctx.db.query("gameweeks").collect()).find((one) => one.number === 1)!;
      await ctx.db.patch(first._id, { stage: "Playoffs", ranUnder: undefined });
    });
    const [second, first] = (await profile(ace))!.weeks;
    expect(first).toMatchObject({ gameweek: 1, bank: 4 * WON_PER_M, value: 110 * WON_PER_M });
    expect(regular).toMatchObject({ gameweek: 1, value: 100 * WON_PER_M });
    expect(second).toMatchObject({ gameweek: 2, bank: secondBefore!.bank! + shift, value: null });
  });

  /** Ace's team after his four transfers: Doran and Oner start, Zeus and Guwon are on the bench; with what each scored. */
  async function swapped() {
    const w = await world();
    const { t, season, ace } = w;
    const points = { Zeus: 9, Rich: 4, Doran: 7, Morgan: 2 };
    const key = (handle: string) => `player:${handle}`;
    await t.run(async (ctx) => {
      const saved = await ctx.db.query("picks").withIndex("by_entry", (q) => q.eq("entry", ace)).collect();
      const bought: Record<string, string> = { Morgan: "Doran", HamBak: "Oner", Rich: "Zeus", Sponge: "Guwon" };
      for (const { entry, slot, benchOrder, team, role, handle = "", captain, buyPrice } of saved) {
        const now = bought[handle];
        await ctx.db.insert("picks", { entry, gameweek: 2, slot, benchOrder, role, captain, buyPrice, ...(now ? { team: "T1", handle: now } : { team, ...(handle && { handle }) }) });
      }
      await ctx.db.insert("weekFigures", { season, gameweek: 2, managers: 1, average: 0, captain: 0, highest: null, picks: Object.entries(points).map(([handle, one]) => ({ key: key(handle), counting: 0, weight: 0, points: one })) });
    });
    /** Gameweek 2 final, with a series for each of these alone. */
    const finish = async (...played: string[]) => {
      await patchGameweek(t, season, 2, { state: "final" });
      await t.run((ctx) => ctx.db.insert("weekStats", { season, gameweek: 2, managers: 1, picks: played.map((handle) => ({ key: key(handle), owners: 1, games: 2, series: 1, points: 0, lines: {} })) }));
    };
    const swaps = async () => Object.fromEntries((await w.profile(ace))!.transfers[0]!.swaps.map((one) => [one.in.name, one]));
    return { ...w, finish, swaps };
  }

  test("Transfers: each week's swaps in the slot the player in took, his role where he isn't starting, and what they gained", async () => {
    const { ace, profile, swaps } = await swapped();
    const { transfers } = (await profile(ace))!;
    expect(transfers.map((one) => one.gameweek)).toEqual([2]);
    expect(transfers[0]).toMatchObject({ unlimited: false, at: expect.any(Number) });
    expect(transfers[0]!.swaps).toHaveLength(4);
    expect(await swaps()).toMatchObject({ Doran: { slot: "top", out: { name: "Morgan" }, gained: 5 }, Zeus: { slot: "top", out: { name: "Rich" } } });
  });

  test("Pts gained counts only what reached the score: a player in who sat on the bench adds nothing (Craig, 2 Jan 2027)", async () => {
    const { finish, swaps } = await swapped();
    expect((await swaps()).Zeus).toMatchObject({ gained: -4 });
    await finish("Doran", "Zeus", "Rich", "Morgan", "Ucal");
    expect((await swaps()).Zeus).toMatchObject({ gained: -4 });
  });

  test("Pts gained counts a player in off the bench who came on as an auto-sub", async () => {
    const { finish, swaps } = await swapped();
    await finish("Zeus", "Rich", "Morgan", "Ucal");
    expect((await swaps()).Zeus).toMatchObject({ gained: 5 });
  });

  test("nothing of a week still open shows: no transfer, no buff, no team", async () => {
    const { t, ace, profile, week } = await world();
    const before = (await profile(ace))!;
    await fourTransfers(t, ace, 3);
    await t.run((ctx) => ctx.db.insert("buffPlays", { entry: ace, gameweek: 3, buff: "Double Captain" }));
    expect(await profile(ace)).toEqual(before);
    expect(before.weeks.map((one) => one.gameweek)).toEqual([2, 1]);
    expect(before.buffsLeft).toContain("Double Captain");
    expect(await week(ace, 3)).toBeNull();
  });

  test("a buff played in the split isn't left; its week names it", async () => {
    const { t, ace, profile } = await world();
    await t.run((ctx) => ctx.db.insert("buffPlays", { entry: ace, gameweek: 1, buff: "Double Captain" }));
    const read = (await profile(ace))!;
    expect(read.buffsLeft).not.toContain("Double Captain");
    expect(read.weeks.at(-1)).toMatchObject({ gameweek: 1, buff: "Double Captain" });
  });

  test("once a split's last gameweek is final its unplayed buffs are lost, so none is left; a week earlier they still are (spec/06, How many, and when)", async () => {
    const { t, season, ace, profile } = await world();
    const remakeLeft = async () => (await profile(ace))!.buffsLeft.includes("Remake");
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) if (row.number >= 3) await ctx.db.patch(row._id, { split: 2 });
    });
    await patchGameweek(t, season, 1, { state: "final" });
    await patchGameweek(t, season, 2, { state: "toCome" });
    expect(await remakeLeft()).toBe(true);
    await patchGameweek(t, season, 2, { state: "final" });
    expect((await profile(ace))!.buffsLeft).toEqual([]);
  });

  test("a final week isn't a split's end while its play-offs have no weeks stored: its buffs are still left (#1198)", async () => {
    const { t, season, ace, profile } = await world();
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).collect()) if (row.number >= 3) await ctx.db.delete(row._id);
    });
    await onlyStagesStored(t, season);
    await patchGameweek(t, season, 2, { state: "final" });
    expect((await profile(ace))!.buffsLeft).toEqual([]);
    await t.run(async (ctx) => {
      const { stages = [] } = (await ctx.db.get(season))!;
      await ctx.db.patch(season, { stages: [...stages, { name: "Playoffs", split: 1, teamCap: 3, budget: null, unlimitedTransfers: false }] });
    });
    expect((await profile(ace))!.buffsLeft).toContain("Remake");
  });

  test("before the team's first deadline the page has no weeks", async () => {
    const { entry, profile } = await world();
    expect(await profile(await entry("New", BRO_SQUAD, 3))).toMatchObject({ team: "New", weeks: [], transfers: [] });
  });

  test("a week's team is as it stood at its deadline", async () => {
    const { ace, bo, week } = await world();
    expect(await week(ace, 1)).toMatchObject({ gameweek: 1, armband: { captain: "Clozer" }, hits: 0 });
    expect(await week(bo, 1)).toMatchObject({ armband: { captain: "Faker" } });
  });

  test("an address naming nobody, or something that isn't a manager, reads as nobody", async () => {
    const { t, season, ace, profile, week } = await world();
    await t.run((ctx) => ctx.db.delete(ace));
    for (const address of ["nobody", "%3Cscript%3E", season, ace]) {
      expect(await profile(address)).toBeNull();
      expect(await week(address, 1)).toBeNull();
      expect(await t.query(weekCheers, { ...LCK, manager: address, gameweek: 1 })).toEqual({ list: [], more: false });
    }
  });

  test("the sim gives no time for a transfer: its clock isn't the real one", async () => {
    const { t, ace, profile } = await world();
    vi.stubEnv(SIM_SETTING, "true");
    await t.run((ctx) => ctx.db.insert("simClock", { now: OE_GAME_1.startedAt + 2 * MS_PER_DAY }));
    expect((await profile(ace))!.transfers[0]!.at).toBeNull();
  });
});

test("spec/14: a week's cheers and jeers, the newest first, each from its sender's team; another week's aren't in it", async () => {
  const { t, season, ace, bo } = await world();
  await t.run(async (ctx) => {
    const [to, from] = [(await ctx.db.get(ace))!.manager, (await ctx.db.get(bo))!.manager];
    for (const [gameweek, kind, text] of [[1, "cheer", "NICE"], [2, "cheer", "GOOD"], [2, "jeer", "BAD"]] as const) await ctx.db.insert("cheers", { season, gameweek, from, to, kind, line: "c01", text });
  });
  const cheers = await t.query(weekCheers, { ...LCK, manager: ace, gameweek: 2 });
  expect(cheers).toEqual({ list: [{ kind: "jeer", text: "BAD", from: "Bo" }, { kind: "cheer", text: "GOOD", from: "Bo" }], more: false });
});

test.each([[100, false], [101, true]])("#1175: with %i cheers and jeers sent, the newest 100 show, and more than shown is %s", async (sent, more) => {
  const { t, season, ace, bo } = await world();
  await t.run(async (ctx) => {
    const [to, from] = [(await ctx.db.get(ace))!.manager, (await ctx.db.get(bo))!.manager];
    for (let i = 0; i < sent; i++) await ctx.db.insert("cheers", { season, gameweek: 2, from, to, kind: "jeer", line: "c01", text: `JEER ${i}` });
  });
  const cheers = await t.query(weekCheers, { ...LCK, manager: ace, gameweek: 2 });
  expect(cheers.list).toHaveLength(100);
  expect(cheers.list[0]!.text).toBe(`JEER ${sent - 1}`);
  expect(cheers.more).toBe(more);
});
