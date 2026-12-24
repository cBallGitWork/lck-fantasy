// What one visit to Points reads (#785): the visitor's own week, the week's games and its stored
// figures, never every manager's week, so it costs the same with 1,000 managers as with one.
import { describe, expect, test } from "vitest";
import { api, internal } from "../_generated/api";
import { bytesReadBy, signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";
import { addTallies, keepFigures, type TallyPage } from "./weekFigures";
import { BRO_SQUAD, T1_SQUAD, world } from "./pointsStore.fixture";

type World = Awaited<ReturnType<typeof world>>;

const MANAGERS = 1_000;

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
});
