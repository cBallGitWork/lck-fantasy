// Stats' counts as stored with a gameweek's points, and the season read back (spec/12, Stats).
import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { sum } from "../../shared/sum";
import { LCK } from "../world/season.fixture";
import { BRO_SQUAD, SQUAD_PRICE, T1_SQUAD, world } from "./pointsStore.fixture";
import { addStats } from "./weekStats";

/** `world` with two managers, one on BRION and one on T1. */
async function managed() {
  const w = await world();
  const { t, season, entry } = w;
  await entry("Ace", BRO_SQUAD);
  await entry("Bea", T1_SQUAD);
  const store = async (gameweek = 1) => {
    const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek, cursor: null });
    await t.mutation(internal.gameweeks.finishWeek.endWeek, { season, gameweek, counted: [], last: false, tally });
  };
  const read = async () => (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!;
  const pick = async (id: string) => (await read()).picks.find((one) => one.id === id)!;
  return { ...w, store, read, pick };
}

describe("a season's stats", () => {
  test("each pick's counts are his stored games', his points his gameweek's", async () => {
    const { t, store, read } = await managed();
    await store();
    const { weeks } = await read();
    expect(weeks.map(({ gameweek }) => gameweek)).toEqual([1]);
    const stored = await t.run(async (ctx) => {
      const clozer = (await ctx.db.query("players").withIndex("by_handle", (q) => q.eq("handle", "Clozer")).unique())!;
      return { stats: await ctx.db.query("gameStats").withIndex("by_player", (q) => q.eq("player", clozer._id)).collect(), games: await ctx.db.query("games").collect(), bro: (await ctx.db.query("teams").collect()).find((team) => team.name.includes("BRION"))! };
    });
    const clozer = weeks[0]!.picks.find((pick) => pick.key === "player:Clozer")!;
    const figures = await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 });
    expect(clozer).toMatchObject({ games: stored.stats.length, series: 1, points: figures!.picks.find((pick) => pick.key === "player:Clozer")!.points });
    for (const line of ["kills", "deaths", "assists"] as const) expect([line, clozer.lines[line]]).toEqual([line, sum(stored.stats.map((game) => game[line]))]);
    expect(clozer.lines.firstBlood ?? 0).toBe(stored.stats.filter((game) => game.firstBlood).length);

    const coach = weeks[0]!.picks.find((pick) => pick.key === "coach:BRO")!;
    const sides = stored.games.map((game) => (game.blue.team === stored.bro._id ? [game.blue, game.red] : [game.red, game.blue]));
    // BRION lost it (myPoints.test.ts).
    expect(coach).toMatchObject({ games: stored.games.length, series: 1, seriesWon: 0 });
    expect(coach.lines.firstTower ?? 0).toBe(sides.filter(([ours]) => ours!.firstTower).length);
    expect(coach.lines.drakes ?? 0).toBe(sides.filter(([ours, theirs]) => ours!.drakes > theirs!.drakes).length);
  });

  test("owned is the share of managers holding him, none before a deadline; form his points per series", async () => {
    const { store, read, pick } = await managed();
    expect(await pick("Clozer")).toMatchObject({ won: SQUAD_PRICE, owned: null, form: 0, move: 0 });
    expect((await read()).weeks).toEqual([]);
    await store();
    const { weeks } = await read();
    // Rich is on Ace's bench: held all the same.
    for (const id of ["Clozer", "Rich", "Faker"]) expect([id, (await pick(id)).owned]).toEqual([id, 0.5]);
    expect((await pick("Clozer")).form).toBe(weeks[0]!.picks.find((one) => one.key === "player:Clozer")!.points);
    expect(await pick("Faker")).toMatchObject({ form: 0 });
  });

  test("stored again, a week's counts are replaced, not added; a week with no game yet is no span but its owners count", async () => {
    const { store, read, pick } = await managed();
    await store();
    const once = await read();
    await store();
    expect(await read()).toEqual(once);
    await store(2);
    expect((await read()).weeks).toEqual(once.weeks);
    expect(await pick("Clozer")).toMatchObject({ owned: 0.5, form: once.picks.find((one) => one.id === "Clozer")!.form });
  });

  test("a price's move is its last weekly one, and none after a price set another way", async () => {
    const { t, season, pick } = await managed();
    const price = (fromGameweek: number, won: number, setBy?: "move") => t.run((ctx) => ctx.db.insert("prices", { season, fromGameweek, team: "BRO", role: "mid", handle: "Clozer", won, setBy }));
    await price(2, SQUAD_PRICE - 200_000, "move");
    const { number } = (await t.run((ctx) => ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", season)).order("desc").first()))!;
    // Every deadline passed: the last gameweek's prices are the ones shown.
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(row._id, { deadline: row.number });
    });
    expect(await pick("Clozer")).toMatchObject({ won: SQUAD_PRICE - 200_000, move: -200_000 });
    await price(number, SQUAD_PRICE);
    expect(await pick("Clozer")).toMatchObject({ won: SQUAD_PRICE, move: 0 });
  });

  test("none for a season that isn't stored", async () => {
    const { t } = await world();
    expect(await t.query(api.gameweeks.weekStats.seasonStats, { ...LCK, year: 1999 })).toBeNull();
  });
});

test("pages of managers add up their owners, and keep the last page's games", () => {
  const row = (owners: number, games: number) => ({ key: "player:Faker", owners, games, series: 1, points: games, lines: { kills: games } });
  expect(addStats([[row(3, 1), { ...row(1, 0), key: "player:Zeus", series: 0, lines: {} }], [row(2, 2)]])).toEqual([row(5, 2), { key: "player:Zeus", owners: 1, games: 0, series: 0, points: 0, lines: {} }]);
});
