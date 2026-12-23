import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { SQUAD, clear, faker, kingen, oner, player, zeus } from "../signIn/store.setup";
import { m } from "../squads/squads.fixture";
import { world } from "../squads/weekStore.setup";
import { signedInAs } from "../test.setup";
import { LCK } from "../world/season.fixture";
import { asAdmin } from "./access.setup";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));

const cuzz = player("Cuzz", "KT", "jungle");
/** Zeus, once he has moved from Hanwha Life to T1. */
const zeusOfT1 = { ...zeus, teamId: "T1" };

afterEach(() => vi.unstubAllEnvs());

async function moving() {
  const at = await world();
  const move = (handle: string, team: string) => asAdmin(at.t).mutation(api.admin.playerMoves.movePlayer, { ...LCK, handle, team });
  return { ...at, move };
}

// spec/01; Craig, 8 Dec 2026: the squad keeps him over the cap; its next confirm must bring the team back within it.
describe("a player moving team mid-split (TR-602)", () => {
  test("the squad keeps him over the cap; a confirm leaving T1 over is refused, one bringing it to 2 goes through", async () => {
    const { move, confirm, read } = await moving();
    // Oner and Faker are T1's: Zeus joining makes 3.
    expect(await move("Zeus", "T1")).toEqual({ gameweek: 1 });
    expect((await read(1))!.squad.starters.map((s) => s.pick.id)).toEqual(SQUAD.starters.map((s) => s.pick.id));
    expect(await refusal(confirm(1, [clear, kingen]))).toEqual({
      rule: "transfers",
      problems: [{ rule: "overTeamCap", teamId: "T1", cap: 2, actual: 3 }],
    });
    // He is T1's now: sent as Hanwha Life's, he is off the roster.
    expect(await refusal(confirm(1, [zeus, kingen]))).toEqual({ rule: "offRoster", pickId: "Zeus" });
    expect(await confirm(1, [oner, cuzz])).toMatchObject({ confirm: 1, bank: m(16) });
    const after = (await read(1))!.squad.starters;
    expect(after.filter((s) => s.pick.teamId === "T1").map((s) => s.pick)).toEqual([zeusOfT1, faker]);
  });

  test("past the first deadline he moves from the gameweek being picked for, at his price, once the prices have moved", async () => {
    const { t, move, pass } = await moving();
    await pass(1);
    expect(await refusal(move("Zeus", "T1"))).toEqual({ rule: "pricesMoving", gameweek: 2 });
    await t.run(async (ctx) => {
      const season = (await ctx.db.query("seasons").first())!._id;
      await ctx.db.insert("priceMoves", { season, gameweek: 1, at: Date.now(), moved: null });
    });
    expect(await move("Zeus", "T1")).toEqual({ gameweek: 2 });
    const rows = await t.run((ctx) => ctx.db.query("prices").collect());
    const his = rows.filter((row) => row.handle === "Zeus").map(({ fromGameweek, team, won }) => ({ fromGameweek, team, won }));
    expect(his).toEqual([
      { fromGameweek: 1, team: "HLE", won: his[0]!.won },
      { fromGameweek: 2, team: "T1", won: his[0]!.won },
    ]);
  });

  test("he moves from his newest team by gameweek, whatever order his prices were stored in", async () => {
    const { t, move, pass } = await moving();
    await pass(1);
    await t.run(async (ctx) => {
      const season = (await ctx.db.query("seasons").first())!._id;
      await ctx.db.insert("priceMoves", { season, gameweek: 1, at: Date.now(), moved: null });
      const { fromGameweek, team, role, handle, won, _id } = (await ctx.db.query("prices").collect()).find((row) => row.handle === "Zeus")!;
      const first = { season, fromGameweek, team, role, handle, won };
      await ctx.db.delete(_id);
      await ctx.db.insert("prices", { ...first, fromGameweek: 2, team: "KT" });
      await ctx.db.insert("prices", first);
    });
    expect(await refusal(move("Zeus", "KT"))).toEqual({ rule: "sameTeam", team: "KT" });
    expect(await move("Zeus", "HLE")).toEqual({ gameweek: 2 });
  });

  test("a move names a player on sale, another of the competition's teams, and comes from an admin", async () => {
    const { t, move } = await moving();
    expect(await refusal(move("Nobody", "T1"))).toEqual({ rule: "noSuchPlayer", handle: "Nobody" });
    expect(await refusal(move("Zeus", "XYZ"))).toEqual({ rule: "noSuchTeam", team: "XYZ" });
    expect(await refusal(move("Zeus", "HLE"))).toEqual({ rule: "sameTeam", team: "HLE" });
    expect(await refusal(signedInAs(t, "manager").mutation(api.admin.playerMoves.movePlayer, { ...LCK, handle: "Zeus", team: "T1" }))).toEqual({
      rule: "notAdmin",
      account: "manager",
    });
  });
});
