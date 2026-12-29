// A held player the season file drops stays his owners' (#1191): readable, off sale to buyers and sold at
// what was paid with no price left, and his week's points still store (spec/02, First prices).
import { describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { refusal } from "../refusal.setup";
import { gameweeksOf } from "../gameweeks/gameweek";
import { LCK } from "../world/season.fixture";
import { SQUAD, faker, scout } from "../signIn/store.setup";
import { m } from "./squads.fixture";
import { season, won, world } from "./weekStore.setup";

type World = Awaited<ReturnType<typeof world>>;

/** The season file loaded again without Faker's price from gameweek `from` on, its deadlines as they stand now. */
async function dropFaker({ t }: World, splits: number[], from = 1) {
  const data = season(splits);
  const stored = await t.run(async (ctx) => gameweeksOf(ctx, (await ctx.db.query("seasons").first())!._id));
  await t.mutation(internal.world.season.loadSeason, {
    data: {
      ...data,
      gameweeks: data.gameweeks.map((gameweek, i) => ({ ...gameweek, deadline: new Date(stored[i]!.deadline).toISOString() })),
      prices: data.prices.map((prices) => (prices.fromGameweek < from ? prices : { ...prices, picks: prices.picks.filter((pick) => pick.handle !== "Faker") })),
    },
  });
}

const scored = ({ t, entry }: World, gameweek: number) =>
  t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique());

describe("a held player the season file drops (#1191)", () => {
  test("before the first deadline: his week and Home open, he is off sale, sold at what was paid, and the week's points store", async () => {
    const w = await world();
    await dropFaker(w, [1, 1, 1]);
    const mine = (await w.myWeek())!;
    expect(mine.sells.find((pick) => pick.id === "Faker")).toMatchObject({ won: won("Faker"), paid: won("Faker") });
    // Captain, he has no price row left to name his team by, so All managers leaves him out.
    await w.lineup(1, SQUAD, "Faker");
    const home = (await w.me.query(api.gameweeks.homeFacts.homeFacts, LCK))!;
    expect(home.managers).toEqual([{ gameweek: 1, managers: 1, captained: null, bought: null, sold: null }]);

    // Still held at the deadline: the week's points store, final, his value what was paid.
    await w.pass(1);
    for (const last of [false, true]) await w.t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: w.seasonId, gameweek: 1, cursor: null, last });
    expect(await scored(w, 1)).toMatchObject({ state: "final", teamValue: m(100) });

    // Sold in gameweek 2 at what was paid.
    const bank = (await w.bank())!;
    expect(await w.confirm(2, [faker, scout])).toMatchObject({ bank: bank + won("Faker") - won("Scout") });
    expect((await w.read(2))!.squad.starters.find((starter) => starter.slot === "mid")!.pick).toEqual(scout);
    // Off sale to a buyer.
    expect(await refusal(w.confirm(2, [scout, faker]))).toEqual({ rule: "unpriced", pickId: "Faker" });
  });

  test("missing from a new split's prices: a team saved for it can sell him, at his old split's price", async () => {
    const w = await world(season([1, 2, 2]));
    await w.pass(1);
    await w.saveSplitTeam(2, SQUAD);
    await dropFaker(w, [1, 2, 2], 2);
    expect((await w.myWeek())!.sells.find((pick) => pick.id === "Faker")).toMatchObject({ won: won("Faker") });
    const bank = (await w.bank())!;
    expect(await w.confirm(2, [faker, scout])).toMatchObject({ bank: bank + won("Faker") - won("Scout") });
  });
});
