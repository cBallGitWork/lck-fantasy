// Flol's fix at the deadline where the team cap drops back inside a split (spec/03, The cap dropping inside a
// split; Craig, 8 and 10 Dec 2026; #692): run by the deadline's price move, kept off the transfers, shown on Transfers.
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { clear, clozer, faker, hype, kingen, kt, player, scout } from "../signIn/store.setup";
import type { SeasonFile } from "../world/season";
import { withLimitless } from "../world/season.fixture";
import { settledGameweeksOf } from "../world/gameweekSettings";
import { capDropTo } from "./capFixStore";
import { pick, PRICE_LINES } from "./priceMoveStore.setup";
import { m } from "./squads.fixture";
import { season, weekTransfers, won, world as weekWorld } from "./weekStore.setup";

const bdd = player("Bdd", "KT", "mid");
const deokdam = player("deokdam", "KT", "bot");
const t1Coach = player("T1", "T1", "coach");

/** Four weeks of one split: Road to MSI's two, three from a team and ₩110m, then the Groups' two, back to 2 and ₩100m. */
function capDrops(): SeasonFile {
  const data = season([1, 1, 1, 1]);
  const budget = data.settings.budget!;
  return {
    ...data,
    priceLines: PRICE_LINES,
    stages: [
      { name: "Road to MSI", split: 1, teamCap: 3, budget: budget + m(10), unlimitedTransfers: false },
      { name: "Groups", split: 1, teamCap: 2, budget, unlimitedTransfers: false },
    ],
    gameweeks: data.gameweeks.map((gameweek) => ({ ...gameweek, stage: gameweek.number <= 2 ? "Road to MSI" : "Groups" })),
  };
}

type World = Awaited<ReturnType<typeof weekWorld>>;

/** Gameweek 3's deadline passed and its move run: Flol's fix with it. */
async function passTheDrop(w: World) {
  await w.pass(3);
  await w.t.action(internal.squads.priceMoveStore.movePrices, { season: w.seasonId, gameweeks: [3] });
}

const fixesOf = ({ t, entry }: World) => t.run((ctx) => ctx.db.query("capFixes").withIndex("by_entry", (q) => q.eq("entry", entry)).collect());

describe("the cap drop", () => {
  test("is the first Groups week after Road to MSI, never inside a stage or across splits", async () => {
    const w = await weekWorld(capDrops());
    const drops = await w.t.run(async (ctx) => {
      const gameweeks = await settledGameweeksOf(ctx, (await ctx.db.get(w.seasonId))!);
      return [1, 2, 3, 4].map((gameweek) => capDropTo(gameweeks, gameweek));
    });
    expect(drops).toEqual([null, null, 2, null]);
  });
});

describe("Flol's fix", () => {
  test("TR-1308: three from T1 at the drop: Faker, the dearest, goes for the cheapest mid within the cap, who takes the C", async () => {
    const w = await weekWorld(capDrops());
    // KT's coach for T1's: Oner, Faker and T1's coach, three from T1, fine in Road to MSI.
    await w.confirm(1, [kt, t1Coach]);
    const bankBefore = m(6) + pick("KT").won - pick("T1").won;
    await passTheDrop(w);

    const week = (await w.read(3))!;
    expect(week.squad.starters.find((s) => s.slot === "mid")!.pick).toEqual(bdd);
    expect(week.armband).toEqual({ captain: "Bdd" });
    // Bought at ₩18.5m and still at it, Faker sells for it; Bdd costs ₩5m.
    expect(await w.bank()).toBe(bankBefore + won("Faker") - won("Bdd"));
    expect(await fixesOf(w)).toMatchObject([{ gameweek: 3, out: { handle: "Faker" }, in: { handle: "Bdd" }, outPrice: won("Faker"), inPrice: won("Bdd") }]);
  });

  test("no transfers: no hit, no confirm, and nothing for the price move to count", async () => {
    const w = await weekWorld(capDrops());
    await w.confirm(1, [kt, t1Coach]);
    await passTheDrop(w);
    expect(await w.t.run(async (ctx) => weekTransfers(ctx, (await ctx.db.get(w.entry))!, 3))).toMatchObject({ hits: 0, hit: 0 });
    expect(await w.t.run((ctx) => ctx.db.query("transfers").withIndex("by_entry", (q) => q.eq("entry", w.entry).eq("gameweek", 3)).collect())).toEqual([]);
    const demand = await w.t.query(internal.squads.priceDemand.demandPage, { season: w.seasonId, gameweek: 4, paginationOpts: { cursor: null, numItems: 10 } });
    expect(demand.picks.filter((pick) => pick.netTransfers !== 0)).toEqual([]);
  });

  test("TR-107: the bank below zero once the raise goes: the dearest pick left is sold until it isn't", async () => {
    const w = await weekWorld(capDrops());
    // ₩6m in the bank, ₩8m spent: −₩2m, within Road to MSI's ₩10m raise, and no team over 2.
    await w.confirm(1, [clozer, scout], [hype, deokdam], [clear, kingen]);
    expect(await w.bank()).toBe(m(-2));
    await passTheDrop(w);
    // Bdd would be KT's third, beside its coach and deokdam: Clozer, sold for Scout, is the cheapest mid within the cap.
    expect(await fixesOf(w)).toMatchObject([{ out: { handle: "Faker" }, in: { handle: "Clozer" } }]);
    expect(await w.bank()).toBe(m(-2) + won("Faker") - won("Clozer"));
  });

  test("a squad within the cap and the budget is left alone, and a second run changes nothing", async () => {
    const w = await weekWorld(capDrops());
    await w.confirm(1, [kt, t1Coach]);
    await passTheDrop(w);
    const bank = await w.bank();
    await w.t.mutation(internal.squads.capFixStore.fixPage, { season: w.seasonId, gameweek: 3, paginationOpts: { cursor: null, numItems: 10 } });
    expect(await fixesOf(w)).toHaveLength(1);
    expect(await w.bank()).toBe(bank);

    const fine = await weekWorld(capDrops());
    await passTheDrop(fine);
    expect(await fixesOf(fine)).toEqual([]);
    expect((await fine.read(3))!.squad.starters.find((s) => s.slot === "mid")!.pick).toEqual(faker);
  });

  test("under Limitless at the drop, it fixes the squad that comes back and leaves the week's own", async () => {
    const w = await weekWorld(withLimitless(capDrops()));
    await w.confirm(1, [kt, t1Coach]);
    await w.pass(2);
    await w.buff(3, "Limitless");
    await passTheDrop(w);
    const mid = async (gameweek: number) => (await w.read(gameweek))!.squad.starters.find((s) => s.slot === "mid")!.pick;
    expect(await mid(3)).toEqual(faker);
    expect(await mid(4)).toEqual(bdd);
  });

  test("Transfers shows its moves the week after, by the deadline they were made at", async () => {
    const w = await weekWorld(capDrops());
    await w.confirm(1, [kt, t1Coach]);
    await passTheDrop(w);
    const deadline = await w.t.run(async (ctx) => (await ctx.db.query("gameweeks").collect()).find((one) => one.number === 3)!.deadline);
    const shown = (await w.myWeek())!;
    expect(shown.gameweek).toBe(4);
    expect(shown.transfers.flol).toEqual({ at: deadline, transfers: [{ out: faker, in: bdd }] });
    expect(shown.transfers.confirms).toEqual([]);
  });

  test("a week with no fix shows none", async () => {
    const w = await weekWorld(capDrops());
    await w.pass(1);
    expect((await w.myWeek())!.transfers.flol).toBeNull();
  });
});
