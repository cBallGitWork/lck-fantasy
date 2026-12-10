import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { LCK_2027 } from "../world/season";
import { MS_PER_DAY } from "../../shared/time";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import type { Pick, Squad } from "./squad";
import { SQUAD, clozer, faker, kingen, m, player, scout, season, world, zeus } from "./weekStore.setup";

const won = (handle: string) => LCK_2027.prices[0]!.picks.find((p) => p.handle === handle)!.won;
const BUDGET = LCK_2027.settings.budget!;
const bdd = player("Bdd", "KT", "mid");

/** Split 1 is gameweek 1, Split 2 gameweeks 2 and 3; gameweek 1's deadline passed, so Split 2's window is open. */
async function split2() {
  const one = await world(season([1, 2, 2]));
  await one.pass(1);
  /** A price for `pick` from `fromGameweek`, as a split's fresh prices or a move store it. */
  const price = (pick: Pick, fromGameweek: number, money: number) =>
    one.t.run(async (ctx) => {
      const { _id } = (await ctx.db.query("seasons").first())!;
      await ctx.db.insert("prices", { season: _id, fromGameweek, team: pick.teamId, role: pick.role, handle: pick.id, won: money });
    });
  /** Passes Split 2's first deadline and runs its deadline job, as the cron does. */
  const deadline = async () => {
    await one.pass(2);
    const season = await one.t.run(async (ctx) => (await ctx.db.query("seasons").first())!._id);
    await one.t.mutation(internal.squads.priceMoveStore.movePrices, { season, gameweeks: [2] });
  };
  return { ...one, price, deadline };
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
