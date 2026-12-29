// A held player the season file gives a new role mid-split stays sellable by his owners (#1193): a pick
// out is checked against the squad held, a pick in against the roster (spec/01, Roles).
import { describe, expect, test, vi } from "vitest";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { internal } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { diable, kingen, ruler, zeus } from "../signIn/store.setup";
import { fullStrengthLine, m } from "./squads.fixture";
import { won, world } from "./weekStore.setup";

describe("a held player priced in a new role from the next week (#1193)", () => {
  test("he sells for a top as his squad holds him; a buy in the wrong role and a sale with the wrong team are refused", async () => {
    const w = await world();
    await w.pass(1);
    await w.price({ ...zeus, role: "jungle" }, 2, won("Zeus"));
    const held = (await w.myWeek())!.squad.starters.find((starter) => starter.pick.id === "Zeus")!.pick;
    expect(held).toEqual(zeus);

    expect(await refusal(w.confirm(2, [{ ...zeus, teamId: "T1" }, kingen]))).toEqual({ rule: "offRoster", pickId: "Zeus" });
    expect(await w.confirm(2, [held, kingen])).toMatchObject({ confirm: 1 });
    expect((await w.read(2))!.squad.starters.find((starter) => starter.slot === "top")!.pick).toEqual(kingen);
    // Bought back, he is the roster's jungler now, never a top.
    expect(await refusal(w.confirm(2, [kingen, zeus]))).toEqual({ rule: "offRoster", pickId: "Zeus" });
  });

  test("loaded before the deadline, his row stands through its price move, the others move and he sells (#1263)", async () => {
    const w = await world();
    await w.t.run((ctx) => ctx.db.patch(w.seasonId, { priceLines: [fullStrengthLine(1)] }));
    await w.pass(1);
    expect(await w.confirm(2, [ruler, diable])).toMatchObject({ confirm: 1 });
    await w.price({ ...zeus, role: "jungle" }, 3, won("Zeus") + m(1));
    await w.pass(2);
    await w.t.action(internal.squads.priceMoveStore.moveAtDeadline, { season: w.seasonId, gameweek: 2 });

    const next = await w.t.run((ctx) => ctx.db.query("prices").withIndex("by_season", (q) => q.eq("season", w.seasonId).eq("fromGameweek", 3)).collect());
    expect(next.filter((row) => row.handle === "Zeus")).toEqual([expect.objectContaining({ role: "jungle", won: won("Zeus") + m(1) })]);
    expect(next.find((row) => row.handle === "Diable")).toMatchObject({ setBy: "move" });
    // The move is stored, so the week's points no longer wait for it (gameweeks/finishWeek.ts).
    expect(await w.t.run((ctx) => ctx.db.query("priceMoves").collect())).toEqual([expect.objectContaining({ gameweek: 2 })]);
    expect(await w.confirm(3, [zeus, kingen])).toMatchObject({ confirm: 1 });
  });
});
