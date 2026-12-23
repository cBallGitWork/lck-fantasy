// A week's team value, for ties, is the one at its deadline however late it is scored
// (spec/08, Tables; Craig, 23 Dec 2026), made with the weekly saves themselves.
import { describe, expect, test, vi } from "vitest";
import { internal } from "../_generated/api";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { SQUAD, clear, clozer, faker, kingen, player, scout, zeus } from "../signIn/store.setup";
import { m } from "../squads/squads.fixture";
import { MS_PER_DAY } from "../../shared/time";
import { patchGameweek } from "./gameweek.setup";
import { season, won, world } from "../squads/weekStore.setup";

type World = Awaited<ReturnType<typeof world>>;

/** `gameweek` scored now, whenever that is: the team value stored with it. */
async function scoredValue({ t, entry, seasonId }: World, gameweek: number) {
  await t.mutation(internal.gameweeks.entryGameweeks.storeGameweekPoints, { season: seasonId, gameweek, cursor: null });
  const row = await t.run((ctx) => ctx.db.query("entryGameweeks").withIndex("by_entry", (q) => q.eq("entry", entry).eq("gameweek", gameweek)).unique());
  return row!.teamValue;
}

/** SQUAD costs ₩94m of the ₩100m budget. */
const START = m(100);

describe("a past week's team value is the one at its deadline", () => {
  test("next week's transfers, made before the week is first scored, don't touch it; nor does their Undo", async () => {
    const w = await world();
    await w.confirm(1, [clozer, scout]);
    await w.pass(1);
    // Zeus is ₩2m dearer from gameweek 2, so selling him then banks half of it.
    await w.price(zeus, 2, won("Zeus") + m(2));
    await w.confirm(2, [zeus, kingen]);
    expect(await scoredValue(w, 1)).toBe(START);
    // Gameweek 2 itself: the ₩2m rise less the half a sale doesn't pay.
    expect(await scoredValue(w, 2)).toBe(START + m(1));
    await w.undo(2, 1);
    expect(await scoredValue(w, 1)).toBe(START);
    expect(await scoredValue(w, 2)).toBe(START + m(2));
  });

  test("weeks with no transfers each keep their own prices and the bank then; a player's move of team changes neither", async () => {
    const w = await world(season([1, 1, 1, 1]));
    await w.price(faker, 2, won("Faker") + m(1));
    await w.price(faker, 3, won("Faker") + m(2));
    await w.price(player("Clear", "T1", "top"), 4, won("Clear"));
    await w.pass(3);
    await w.confirm(4, [clozer, scout], [faker, player("Bdd", "KT", "mid")]);
    expect([await scoredValue(w, 1), await scoredValue(w, 2), await scoredValue(w, 3)]).toEqual([START, START + m(1), START + m(2)]);
  });

  /** Split 1 is gameweeks 1 and 2, its second with Zeus sold at a rise; both deadlines passed. */
  async function splitOver() {
    const w = await world(season([1, 1, 2, 2]));
    await w.confirm(1, [clear, kingen]);
    await w.pass(1);
    await w.price(zeus, 2, won("Zeus") + m(2));
    await w.confirm(2, [zeus, clear]);
    await w.pass(2);
    const values = async () => [await scoredValue(w, 1), await scoredValue(w, 2)];
    expect(await values()).toEqual([START, START + m(1)]);
    // Split 2 has its own prices.
    await w.price(faker, 3, won("Faker") + m(3));
    return { ...w, values };
  }

  test("a new team saved for Split 2, and its transfers, leave Split 1's weeks as they were", async () => {
    const w = await splitOver();
    // Within Split 2's window.
    await patchGameweek(w.t, w.seasonId, 3, { deadline: Date.now() + MS_PER_DAY });
    await w.saveSplitTeam(3, SQUAD);
    await w.confirm(3, [faker, scout]);
    expect(await w.values()).toEqual([START, START + m(1)]);
    // Split 2's week: its budget, whatever Split 1 made.
    await w.pass(3);
    await w.confirm(4, [scout, faker]);
    expect(await scoredValue(w, 3)).toBe(START);
  });

  test("a team Flol keeps for Split 2 leaves them too", async () => {
    const w = await splitOver();
    await w.pass(3);
    await w.t.action(internal.squads.priceMoveStore.movePrices, { season: w.seasonId, gameweeks: [3] });
    expect(await w.values()).toEqual([START, START + m(1)]);
    expect(await scoredValue(w, 3)).toBe(START);
  });
});
