// Bare flol.gg's top scorers (spec/16, One account, two regions): one in each role, from the last final gameweek's stored figures.
import { expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { coachKey, playerKey, PLAYER_ROLES } from "../squads/squad";
import { pricedPickKey, priceRowsOf } from "../world/season";
import { LCK } from "../world/season.fixture";
import { storeMarkets } from "../world/markets";
import { WON_PER_M } from "../../shared/money";
import { patchGameweek } from "./gameweek.setup";
import { BRO_SQUAD, world } from "./pointsStore.fixture";

const topScorers = api.gameweeks.topScorers.topScorers;

/** `world` with BRION v KRX's gameweek 1 scored, and the only one final. */
async function scored() {
  const w = await world();
  const { t, season, entry } = w;
  await entry("Ana", BRO_SQUAD);
  const { tally } = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek: 1, cursor: null });
  await t.mutation(internal.gameweeks.finishWeek.endWeek, { season, gameweek: 1, counted: [], last: false, tally });
  for (const number of [1, 2, 3]) await patchGameweek(t, season, number, { state: number === 1 ? "final" : "toCome" });
  /** Gameweek 1's figures with these points and everyone else on 1. */
  const give = (points: Record<string, number>) =>
    t.run(async (ctx) => {
      const row = (await ctx.db.query("weekFigures").first())!;
      await ctx.db.patch(row._id, { picks: row.picks.map((pick) => ({ ...pick, points: points[pick.key] ?? 1 })) });
    });
  return { ...w, give };
}

test("read with no sign-in: one player in each role, in role order, with his own points, a Captain's not multiplied", async () => {
  const { t } = await scored();
  const { gameweek, scorers } = (await t.query(topScorers, LCK))!;
  expect(gameweek).toBe(1);
  expect(scorers.map(({ role }) => role)).toEqual([...PLAYER_ROLES]);
  const figures = (await t.query(api.gameweeks.weekFigures.weekFigures, { ...LCK, gameweek: 1 }))!;
  for (const { name, points } of scorers) expect(figures.picks.find(({ key }) => key === playerKey(name))?.points).toBe(points);
  // Clozer is Ana's Captain: his own points, and nobody in the mid lane has more.
  const mid = scorers.find(({ role }) => role === "mid")!;
  const mids = ["Clozer", "Ucal"].map((name) => figures.picks.find(({ key }) => key === playerKey(name))!.points);
  expect(mid.points).toBe(Math.max(...mids));
});

test("a coach is nobody's top scorer, however many he has", async () => {
  const { t, give } = await scored();
  await give({ [coachKey("BRO")]: 60, [playerKey("Clozer")]: 20 });
  const { scorers } = (await t.query(topScorers, LCK))!;
  expect(scorers).toHaveLength(PLAYER_ROLES.length);
  expect(scorers).toContainEqual({ role: "mid", name: "Clozer", team: "BRO", points: 20 });
});

test("level on points, the dearer player that week, then the first by handle", async () => {
  const { t, season, give } = await scored();
  await give({ [playerKey("Clozer")]: 20, [playerKey("Ucal")]: 20 });
  const mid = async () => (await t.query(topScorers, LCK))!.scorers.find(({ role }) => role === "mid")!.name;
  expect(await mid()).toBe("Clozer");
  await t.run(async (ctx) => {
    const ucal = (await priceRowsOf(ctx, season)).find((row) => pricedPickKey(row) === playerKey("Ucal"))!;
    await ctx.db.patch(ucal._id, { won: 11 * WON_PER_M });
    await storeMarkets(ctx, season);
  });
  expect(await mid()).toBe("Ucal");
});

test("a player with no price that week still counts, in the role he played (spec/02)", async () => {
  const { t, season, give } = await scored();
  await t.run(async (ctx) => {
    for (const row of await priceRowsOf(ctx, season)) if (pricedPickKey(row) === playerKey("Clozer")) await ctx.db.delete(row._id);
    await storeMarkets(ctx, season);
  });
  await give({ [playerKey("Clozer")]: 40 });
  expect((await t.query(topScorers, LCK))!.scorers).toContainEqual({ role: "mid", name: "Clozer", team: "BRO", points: 40 });
});

test("none before a gameweek is final, nor before the season is loaded", async () => {
  const { t, season } = await scored();
  await patchGameweek(t, season, 1, { state: "live" });
  expect(await t.query(topScorers, LCK)).toBeNull();
  expect(await t.query(topScorers, { ...LCK, year: LCK.year + 100 })).toBeNull();
});
