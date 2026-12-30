// What one visit to Points reads (#785): the visitor's own week, the week's games and its stored
// figures, never every manager's week, so it costs the same with 1,000 managers as with one.
import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { bytesReadBy, signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";
import { addTallies, keepFigures, type TallyPage } from "./weekFigures";
import { BRO_SQUAD, loadCopies, T1_SQUAD, world } from "./pointsStore.fixture";
import { patchGameweek } from "./gameweek.setup";
import { OE_FIXTURE_GAMES } from "../feeds/fixtures/oe.fixture";
import { MS_PER_HOUR } from "../../shared/time";

type World = Awaited<ReturnType<typeof world>>;

const MANAGERS = 1_000;
/** A full LCK week's games, about 20 (#1205), as the fixture's series and copies of it a few hours apart, inside
 *  gameweek 1's day. */
const FULL_WEEK_GAMES = 20;
const FULL_WEEK_COPIES = Math.ceil(FULL_WEEK_GAMES / OE_FIXTURE_GAMES.length) - 1;
const COPIES_APART_MS = 3 * MS_PER_HOUR;

/** Gameweek 1's points stored for every manager, a page at a time, and its figures kept, as the week's job does. */
async function storePoints({ t, season }: World) {
  const pages: TallyPage[] = [];
  for (let cursor: string | null = null, done = false; !done; ) {
    const page: TallyPage = await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season, gameweek: 1, cursor });
    pages.push(page);
    cursor = page.continueCursor;
    done = page.isDone;
  }
  await t.run((ctx) => keepFigures(ctx, { season, gameweek: 1 }, addTallies(pages), true));
}

/** The bytes Ace's visit to gameweek 1 on Points reads: his week, the week's games and its figures. */
const visit = ({ t }: World) =>
  bytesReadBy(async () => {
    const week = { ...LCK, gameweek: 1 };
    await signedInAs(t, "Ace").query(api.gameweeks.myPoints.myWeekPoints, week);
    await t.query(api.gameweeks.myPoints.playedGames, week);
    await t.query(api.gameweeks.weekFigures.weekFigures, week);
  });

describe("a visit to Points", () => {
  test("reads one manager's week, the same with 1,000 managers as with one", async () => {
    const w = await world();
    // Each game's Leaguepedia page, about 150 KB as 2026's were: a visit reads none.
    await w.t.run(async (ctx) => {
      for (const game of await ctx.db.query("games").collect()) await ctx.db.insert("gamePages", { game: game._id, page: "x".repeat(150_000) });
    });
    await w.entry("Ace", BRO_SQUAD);
    await storePoints(w);
    const alone = await visit(w);
    for (let i = 1; i < MANAGERS; i++) await w.entry(`Manager ${i}`, i % 2 === 0 ? BRO_SQUAD : T1_SQUAD);
    await storePoints(w);
    const crowded = await visit(w);
    // The figures row holds a line per pick owned, so it grows by T1's picks; nothing else does.
    expect(crowded - alone).toBeLessThan(5_000);
    // Before #785 a visit read 26 to 66 MB.
    expect(crowded).toBeLessThan(250_000);
  }, 120_000);

  test("reads none of a full week's Oracle's Elixir rows", async () => {
    const w = await world();
    // BRION v KRX again every few hours of the week, as many games as a full LCK week has, loaded while it is open.
    const { state } = await w.t.run(async (ctx) => (await ctx.db.query("gameweeks").withIndex("by_season", (q) => q.eq("season", w.season).eq("number", 1)).unique())!);
    await patchGameweek(w.t, w.season, 1, { state: "live" });
    for (let copy = 1; copy <= FULL_WEEK_COPIES; copy++) await loadCopies(w.t, `copy-${copy}`, OE_FIXTURE_GAMES.map((_, game) => ({ game, later: copy * COPIES_APART_MS })));
    await patchGameweek(w.t, w.season, 1, { state });
    expect(await w.t.run(async (ctx) => (await ctx.db.query("games").collect()).length)).toBeGreaterThanOrEqual(FULL_WEEK_GAMES);
    await w.entry("Ace", BRO_SQUAD);
    await storePoints(w);
    const before = await visit(w);
    // Each game's rows twice the size: before #1205 a visit read them all, about 31 KB a game.
    await w.t.run(async (ctx) => {
      for (const { _id, rows } of await ctx.db.query("gameRows").collect()) await ctx.db.patch(_id, { rows: [...rows, ...rows] });
    });
    expect(await visit(w)).toBe(before);
    // The week's market is one row and only past weeks' settings are read (#1205), so most of the rest is the
    // week's stats and lineup rows, about 120 KB for its 21 games, through playedGames. #1205 hoped for about 150 KB.
    expect(before).toBeLessThan(200_000);
  }, 120_000);
});
