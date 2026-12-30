import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import { patchGameweek } from "../gameweeks/gameweek.setup";
import { T1_SQUAD, world } from "../gameweeks/pointsStore.fixture";
import { signedInAs } from "../test.setup";
import { keepMoves } from "./weekMoves";

/** Managers in Overall with points stored for gameweeks 1 and 2, `null` for one who joined in the second. */
async function stored(points: Record<string, [number | null, number]>) {
  const w = await world();
  const { t, season } = w;
  for (const number of [1, 2]) await patchGameweek(t, season, number, { pointsIn: true });
  for (const [name, [first, second]] of Object.entries(points)) {
    const entry = await w.entry(name, T1_SQUAD, first === null ? 2 : 1);
    await signedInAs(t, name).mutation(internal.leagues.store.enterAutoLeagues, { entry });
    await t.run(async (ctx) => {
      for (const [i, one] of [first ?? 0, second].entries()) await ctx.db.insert("entryGameweeks", { season, entry, gameweek: i + 1, points: one, hitPoints: 0, state: "final" });
    });
  }
  const keep = (gameweek: number) => t.action((ctx) => keepMoves(ctx, { season, gameweek }));
  const kept = (gameweek: number) =>
    t.run(async (ctx) => {
      const rows = (await ctx.db.query("entryGameweeks").collect()).filter((row) => row.gameweek === gameweek);
      return Object.fromEntries(await Promise.all(rows.map(async (row) => [(await ctx.db.get(row.entry))!.teamName, [row.rankMove ?? null, row.band ?? null]])));
    });
  return { ...w, keep, kept };
}

describe("a week's rank moves and bands (spec/14, Lines)", () => {
  test("places gained and lost on the season's table, none for one who has just joined; the week's best score is high and its worst low", async () => {
    // After gameweek 1: Jun 30, Minji 20, Dan 10. After 2: Dan 60, Jun 35, Minji 30, Ella 20.
    const { keep, kept } = await stored({ Jun: [30, 5], Minji: [20, 10], Dan: [10, 50], Ella: [null, 20] });
    await keep(2);
    expect(await kept(2)).toEqual({ Dan: [2, "high"], Jun: [-1, "low"], Minji: [-1, "middle"], Ella: [0, "middle"] });
    expect(await kept(1)).toMatchObject({ Dan: [null, null] });
  });

  test("the season's first week moves nobody", async () => {
    const { keep, kept } = await stored({ Jun: [30, 5], Minji: [20, 10] });
    await keep(1);
    expect(await kept(1)).toEqual({ Jun: [0, "high"], Minji: [0, "low"] });
  });

  test("spec/12, History: the overall rank after the week, and the rank in the week alone", async () => {
    const { t, keep } = await stored({ Jun: [30, 5], Minji: [20, 10], Dan: [10, 50], Ella: [null, 20] });
    await keep(2);
    const ranks = await t.run(async (ctx) => {
      const rows = (await ctx.db.query("entryGameweeks").collect()).filter((row) => row.gameweek === 2);
      return Object.fromEntries(await Promise.all(rows.map(async (row) => [(await ctx.db.get(row.entry))!.teamName, [row.rank, row.weekRank]])));
    });
    expect(ranks).toEqual({ Dan: [1, 1], Jun: [2, 4], Minji: [3, 3], Ella: [4, 2] });
  });

  test("a season stored before it held the band's share keeps no band", async () => {
    const { t, season, keep, kept } = await stored({ Jun: [30, 5] });
    await t.run(async (ctx) => ctx.db.patch(season, { settings: { ...(await ctx.db.get(season))!.settings, cheerLines: undefined } }));
    await keep(1);
    expect(await kept(1)).toEqual({ Jun: [0, null] });
  });
});
