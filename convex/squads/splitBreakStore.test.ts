import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { MADE_UP_2027 } from "../world/season.fixture";
import { MS_PER_DAY } from "../../shared/time";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { ENTRIES_PER_PAGE } from "../gameweeks/pointsStore";
import { allPicks, pickKey, type Pick, type Squad } from "./squad";
import { fullStrengthLine } from "./squads.fixture";
import { writeWeek } from "./storedWeek";
import { SQUAD, clozer, faker, kingen, m, player, scout, season, won, world, zeus } from "./weekStore.setup";

const BUDGET = MADE_UP_2027.settings.budget!;
const bdd = player("Bdd", "KT", "mid");

/** Split 1 is gameweek 1, Split 2 the rest (gameweeks 2 and 3 by default); gameweek 1's deadline passed, so Split 2's window is open. */
async function split2(data = season([1, 2, 2])) {
  const one = await world(data);
  await one.pass(1);
  const seasonId = await one.t.run(async (ctx) => (await ctx.db.query("seasons").first())!._id);
  /** Passes Split 2's first deadline and runs its deadline job, as the cron does. */
  const deadline = async () => {
    await one.pass(2);
    await one.t.action(internal.squads.priceMoveStore.movePrices, { season: seasonId, gameweeks: [2] });
  };
  return { ...one, seasonId, deadline };
}

/** SQUAD with `out` swapped for `pickIn` where he stood. */
const swapped = (out: string, pickIn: Pick): Squad => ({
  starters: SQUAD.starters.map((s) => (s.pick.id === out ? { ...s, pick: pickIn } : s)),
  bench: SQUAD.bench.map((p) => (p.id === out ? pickIn : p)),
});

describe("Split 2 starts on an empty pitch (spec/03, Between the splits; Craig, 10 Dec 2026)", () => {
  test("TR-103: the window opens with the full split budget: a new team's bank is the budget less its cost, not the old team repriced", async () => {
    const { saveSplitTeam, confirm, read, bank, price } = await split2();
    // Faker is ₩9m dearer in Split 2: the old team would be worth ₩103m and leave −₩3m.
    await price(faker, 2, won("Faker") + m(9));
    expect(await refusal(confirm(2, [clozer, scout]))).toEqual({ rule: "noTeamYet", gameweek: 2 });
    const team = swapped("Faker", bdd);
    expect(await saveSplitTeam(2, team)).toEqual({ bank: BUDGET - m(94) + won("Faker") - won("Bdd"), captain: "Ruler" });
    expect(await bank()).toBe(BUDGET - m(94) + won("Faker") - won("Bdd"));
    const week = (await read(2))!;
    expect(week.squad).toEqual(team);
    expect(week.buyPrices["player:Zeus"]).toBe(won("Zeus"));
    // Once saved, the split's first week trades as the season's first: transfers, free and unlimited.
    expect(await refusal(saveSplitTeam(2, team))).toEqual({ rule: "teamSaved", gameweek: 2 });
    expect(await confirm(2, [clozer, scout])).toMatchObject({ hit: 0 });
  });

  test("a new team is held to the split's budget and the squad's rules", async () => {
    const { saveSplitTeam, price } = await split2();
    await price(faker, 2, won("Faker") + m(9));
    expect(await refusal(saveSplitTeam(2, SQUAD))).toEqual({ rule: "overBudget", bank: -m(3) });
    const thirdHle = swapped("Clozer", player("Zeka", "HLE", "mid"));
    expect(await refusal(saveSplitTeam(2, thirdHle))).toMatchObject({ rule: "squad", problems: [{ rule: "overTeamCap", teamId: "HLE" }] });
  });

  test("a new team's picks are the market's: one sent as another team's, or with no price, is refused (spec/01, spec/03)", async () => {
    const { saveSplitTeam } = await split2();
    // Faker sent as Gen.G's would slip past the cap of 2 from T1.
    expect(await refusal(saveSplitTeam(2, swapped("Faker", player("Faker", "GEN", "mid"))))).toEqual({ rule: "offRoster", pickId: "Faker" });
    expect(await refusal(saveSplitTeam(2, swapped("Faker", player("Nobody", "NS", "mid"))))).toEqual({ rule: "unpriced", pickId: "Nobody" });
  });

  test("Split 1's first week is no new start: its team is changed by transfers", async () => {
    const { saveSplitTeam } = await world(season([1, 2, 2]));
    expect(await refusal(saveSplitTeam(1, SQUAD))).toEqual({ rule: "teamSaved", gameweek: 1 });
  });

  test("TR-096: between the splits the window is locked until it opens, for a new team and the old alike (spec/03)", async () => {
    const { t, saveSplitTeam, confirm } = await split2();
    // Gameweek 2 opens Split 2, 20 days off: its window opens 14 days before, in 6 days.
    const deadline = Date.now() + 20 * MS_PER_DAY;
    await t.run(async (ctx) => {
      const gameweek = (await ctx.db.query("gameweeks").collect()).find((row) => row.number === 2)!;
      await ctx.db.patch(gameweek._id, { deadline });
    });
    const locked = { rule: "transfersLocked", opensAt: deadline - 14 * MS_PER_DAY };
    expect(await refusal(saveSplitTeam(2, SQUAD))).toEqual(locked);
    expect(await refusal(confirm(2, [clozer, scout]))).toEqual(locked);
  });
});

describe("a manager who saves no Split 2 team keeps his Split 1 team, fixed by Flol (spec/03)", () => {
  test("TR-432, TR-433: worth ₩103m against ₩100m, Faker, the dearest and Captain, goes; whoever starts at mid wears C", async () => {
    const { read, bank, price, deadline } = await split2();
    await price(faker, 2, won("Faker") + m(9));
    await deadline();
    const week = (await read(2))!;
    // The cheapest mid within the cap of 2 takes his slot: Bdd, KT's second pick beside the coach.
    expect(week.squad).toEqual(swapped("Faker", bdd));
    expect(week.armband).toEqual({ captain: "Bdd" });
    expect(week.buyPrices["player:Bdd"]).toBe(won("Bdd"));
    expect(await bank()).toBe(-m(3) + won("Faker") + m(9) - won("Bdd"));
  });

  test("a kept player who moved team counts for his new one: Clear's move to T1 makes three, so Faker, the dearest, goes (spec/01)", async () => {
    const { read, price, deadline } = await split2();
    await price(player("Clear", "T1", "top"), 2, won("Clear"));
    await deadline();
    const picks = allPicks((await read(2))!.squad);
    expect(picks.filter((pick) => pick.teamId === "T1").map((pick) => pick.id).sort()).toEqual(["Clear", "Oner"]);
    expect(picks.map((pick) => pick.id)).not.toContain("Faker");
  });

  test("a kept team within the budget stands as it was, its bank the budget less its Split 2 value", async () => {
    const { read, bank, price, deadline } = await split2();
    await price(zeus, 2, won("Zeus") + m(1));
    await deadline();
    const week = (await read(2))!;
    expect(week.squad).toEqual(SQUAD);
    expect(week.armband).toEqual({ captain: "Faker" });
    // Split 2's price is his buying price, so Split 1's rise isn't halved again.
    expect(week.buyPrices["player:Zeus"]).toBe(won("Zeus") + m(1));
    expect(await bank()).toBe(m(5));
  });

  test("TR-832: Flol's sale and buy don't move prices at the next deadline (Craig, 10 Dec 2026)", async () => {
    const { t, seasonId, price, deadline, pass } = await split2(season([1, 2, 2, 2]));
    await price(faker, 2, won("Faker") + m(9));
    await deadline();
    await t.run((ctx) => ctx.db.patch(seasonId, { priceLines: [fullStrengthLine(2)] }));
    // The only manager, so a sale counted would be all of them selling Faker: a step down, Bdd a step up.
    await pass(3);
    await t.action(internal.squads.priceMoveStore.movePrices, { season: seasonId, gameweeks: [3] });
    const moved = await t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", seasonId).eq("fromGameweek", 4)).collect());
    expect(moved.filter((row) => row.handle === "Faker" || row.handle === "Bdd")).toEqual([]);
  });

  test("TR-832: Flol's sale and buy don't count in the tie chain (Craig, 10 Dec 2026)", async () => {
    const { t, entry, seasonId, price, deadline } = await split2();
    await price(faker, 2, won("Faker") + m(9));
    await deadline();
    // The tie chain's first step counts the entry's stored transfers (transfersAt): the fix stores none.
    expect(await t.run((ctx) => ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", entry)).collect())).toEqual([]);
    await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: seasonId, gameweek: 2, cursor: null });
    const row = await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", 2)).unique());
    expect(row?.transfers).toBe(0);
  });

  test("teams are kept a page of managers at a time, each kept once however often its page runs", async () => {
    const { t, entry, seasonId, pass, deadline } = await split2();
    const managers = ENTRIES_PER_PAGE + 1;
    const week = { squad: SQUAD, armband: { captain: faker.id }, buyPrices: new Map(allPicks(SQUAD).map((pick) => [pickKey(pick), 0])) };
    await t.run(async (ctx) => {
      const { manager, season, teamName, favouriteTeam, firstGameweek, bank } = (await ctx.db.get(entry))!;
      for (let i = 1; i < managers; i++) {
        const other = await ctx.db.insert("entries", { manager, season, teamName, favouriteTeam, firstGameweek, bank });
        await writeWeek(ctx, other, 1, week);
      }
    });
    await pass(2);
    const page = () => t.mutation(internal.squads.splitBreakStore.keepSplitTeams, { season: seasonId, gameweek: 2, paginationOpts: { cursor: null, numItems: ENTRIES_PER_PAGE } });
    expect(await page()).toMatchObject({ kept: ENTRIES_PER_PAGE, isDone: false });
    expect(await page()).toMatchObject({ kept: 0 });
    // The deadline's run, after one that stopped part-way, keeps the rest.
    await deadline();
    const kept = await t.run(async (ctx) => (await ctx.db.query("picks").collect()).filter((row) => row.gameweek === 2));
    expect(kept).toHaveLength(managers * allPicks(SQUAD).length);
    // About a second alone; the full suite in parallel slows it past the default.
  }, 60_000);

  test("a team saved for Split 2 is left alone", async () => {
    const { saveSplitTeam, read, bank, deadline } = await split2();
    const team = swapped("Clear", kingen);
    await saveSplitTeam(2, team);
    const saved = await bank();
    await deadline();
    expect((await read(2))!.squad).toEqual(team);
    expect(await bank()).toBe(saved);
  });
});
