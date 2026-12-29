// A held player the season file gives a new role mid-split stays sellable by his owners (#1193): a pick
// out is checked against the squad held, a pick in against the roster (spec/01, Roles).
import { describe, expect, test, vi } from "vitest";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import { refusal } from "../refusal.setup";
import { kingen, zeus } from "../signIn/store.setup";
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
});
