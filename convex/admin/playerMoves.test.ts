import { afterEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../_generated/api";
import { refusal } from "../refusal.setup";
import { SQUAD, clear, faker, kingen, oner, player, zeus } from "../signIn/store.setup";
import { m } from "../squads/squads.fixture";
import { season, world } from "../squads/weekStore.setup";
import { signedInAs } from "../test.setup";
import type { SeasonFile } from "../world/season";
import { LCK } from "../world/season.fixture";
import { asAdmin } from "./access.setup";
import { storeMarkets } from "../world/markets";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));

const cuzz = player("Cuzz", "KT", "jungle");
/** Zeus, once he has moved from Hanwha Life to T1. */
const zeusOfT1 = { ...zeus, teamId: "T1" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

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

  // #1076: his rows are saved with HLE, and nobody saves the squad again.
  test("a squad nobody saves again shows him on his new team from that week, and on his old one before it", async () => {
    const { t, seasonId, entry, me, move, pass } = await moving();
    await pass(1);
    await t.run((ctx) => ctx.db.insert("priceMoves", { season: seasonId, gameweek: 1, at: 1_000, moved: 0 }));
    expect(await move("Zeus", "T1")).toEqual({ gameweek: 2 });
    const stats = async () => (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!.picks.find((pick) => pick.id === "Zeus")!;
    // Week 1 is still being played, and he plays it for Hanwha Life.
    expect(await stats()).toMatchObject({ teamId: "T1", playedFor: [{ gameweek: 1, team: "HLE" }] });
    await pass(2);
    const teamOf = (squad: { starters: { pick: { id: string; teamId: string } }[] }) => squad.starters.find(({ pick }) => pick.id === "Zeus")!.pick.teamId;
    for (const [gameweek, team] of [[1, "HLE"], [2, "T1"]] as const) {
      expect([gameweek, teamOf((await me.query(api.gameweeks.myPoints.myWeekPoints, { ...LCK, gameweek }))!.week!.squad)]).toEqual([gameweek, team]);
      expect([gameweek, teamOf((await t.query(api.profile.page.managerWeek, { ...LCK, manager: entry, gameweek }))!.squad)]).toEqual([gameweek, team]);
    }
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("gameweeks").collect()) if (row.number === 1) await ctx.db.patch(row._id, { state: "final" });
    });
    expect((await stats()).playedFor).toBeUndefined();
  });

  // #1069: the row is both the weekly move's price and the admin's team.
  describe("his price having moved at the deadline before", () => {
    /** Week 1's deadline passed with Zeus up ₩0.1m for Week 2, and what Price changes and Stats say of him. */
    async function risen(rose = true) {
      const at = await moving();
      await at.pass(1);
      const { won, seasonId } = await at.t.run(async (ctx) => {
        const { season: seasonId, team, role, handle, won } = (await ctx.db.query("prices").collect()).find((row) => row.handle === "Zeus")!;
        if (rose) await ctx.db.insert("prices", { season: seasonId, fromGameweek: 2, team, role, handle, won: won + m(0.1), setBy: "move" });
        await ctx.db.insert("priceMoves", { season: seasonId, gameweek: 1, at: 1_000, moved: rose ? 1 : 0 });
        await storeMarkets(ctx, seasonId);
        return { won, seasonId };
      });
      const changes = async () => {
        const { weeks } = (await at.t.query(api.squads.priceChanges.priceChanges, LCK))!;
        return weeks.flatMap((week) => week.changes.map(({ id, teamId, was, now }) => ({ gameweek: week.gameweek, id, teamId, was, now })));
      };
      const stats = async () => {
        const { teamId, move } = (await at.t.query(api.gameweeks.weekStats.seasonStats, LCK))!.picks.find((pick) => pick.id === "Zeus")!;
        return { teamId, move };
      };
      return { ...at, won, seasonId, changes, stats };
    }

    test("moved to T1, Price changes and Stats keep his rise, and the season file loaded again leaves both", async () => {
      const { t, move, won, changes, stats } = await risen();
      expect(await move("Zeus", "T1")).toEqual({ gameweek: 2 });
      const rise = [{ gameweek: 2, id: "Zeus", teamId: "T1", was: won, now: won + m(0.1) }];
      expect(await changes()).toEqual(rise);
      expect(await stats()).toEqual({ teamId: "T1", move: m(0.1) });
      await t.mutation(internal.world.season.loadSeason, { data: season() });
      expect(await changes()).toEqual(rise);
      expect(await stats()).toEqual({ teamId: "T1", move: m(0.1) });
      // Moved again that week, it is still the weekly move's price.
      await move("Zeus", "KT");
      expect(await changes()).toEqual([{ ...rise[0]!, teamId: "KT" }]);
    });

    // #1060: a card's series not stored yet shows the week being played's price.
    test("Stats keeps his price for the week still being played, and drops it once that week is final", async () => {
      const { t, won } = await risen();
      const zeusOf = async () => (await t.query(api.gameweeks.weekStats.seasonStats, LCK))!.picks.find((pick) => pick.id === "Zeus")!;
      expect(await zeusOf()).toMatchObject({ won: won + m(0.1), pricedFor: [{ gameweek: 1, won }] });
      await t.run(async (ctx) => void (await Promise.all((await ctx.db.query("gameweeks").collect()).filter((row) => row.number === 1).map((row) => ctx.db.patch(row._id, { state: "final" })))));
      expect((await zeusOf()).pricedFor).toBeUndefined();
    });

    test("a price the season file then sets for that week is the file's, no move", async () => {
      const { t, move, changes, stats } = await risen();
      await move("Zeus", "T1");
      const data = structuredClone(season());
      data.prices.push({ fromGameweek: 2, picks: [{ ...data.prices[0]!.picks.find((pick) => pick.handle === "Zeus")!, won: m(9) }] });
      await t.mutation(internal.world.season.loadSeason, { data });
      expect(await changes()).toEqual([]);
      expect(await stats()).toEqual({ teamId: "T1", move: 0 });
    });

    test("moved a week after his rise, at the same price, his last move stands and no new one is listed", async () => {
      const { t, seasonId, pass, move, stats, changes } = await risen();
      await pass(2);
      await t.run((ctx) => ctx.db.insert("priceMoves", { season: seasonId, gameweek: 2, at: 2_000, moved: 0 }));
      expect(await move("Zeus", "T1")).toEqual({ gameweek: 3 });
      expect(await stats()).toEqual({ teamId: "T1", move: m(0.1) });
      expect((await changes()).map(({ gameweek, teamId }) => ({ gameweek, teamId }))).toEqual([{ gameweek: 2, teamId: "HLE" }]);
    });

    test("with no price move of his own, a team move lists none", async () => {
      const { move, changes, stats } = await risen(false);
      await move("Zeus", "T1");
      expect(await changes()).toEqual([]);
      expect(await stats()).toEqual({ teamId: "T1", move: 0 });
    });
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

describe("the players an admin can move (#1015; AC-897)", () => {
  const COMPETITION = { competition: "LCK" };

  test("every player on sale by team and name, never a coach, with the teams and the week he would move from", async () => {
    const { t, move, pass } = await moving();
    const admin = asAdmin(t);
    const before = await admin.query(api.admin.playerMoves.playerMoves, COMPETITION);
    expect(before).toMatchObject({ season: { label: "LCK 2027", year: 2027 }, gameweek: 1 });
    expect(before.players).toContainEqual({ handle: "Zeus", name: "Zeus", team: "HLE" });
    expect(before.players.map((one) => one.team)).toEqual([...before.players.map((one) => one.team)].sort());
    // KT's coach alone is in the squad's prices as KT; a team with only a coach on sale can still be moved to.
    expect(before.teams).toEqual([...new Set(before.teams)].sort());
    expect(before.teams).toContain("KT");
    expect(before.players.map((one) => one.handle)).not.toContain("KT");
    await move("Zeus", "T1");
    expect((await admin.query(api.admin.playerMoves.playerMoves, COMPETITION)).players).toContainEqual({ handle: "Zeus", name: "Zeus", team: "T1" });
    await pass(1);
    expect((await admin.query(api.admin.playerMoves.playerMoves, COMPETITION)).gameweek).toBe(2);
  });

  test("a renamed player shows his new name, and only an admin reads the list", async () => {
    const { t } = await moving();
    await t.run((ctx) => ctx.db.insert("players", { handle: "Zeus", oeId: "oe-zeus", name: "Zeus the Second" }));
    expect((await asAdmin(t).query(api.admin.playerMoves.playerMoves, COMPETITION)).players).toContainEqual({ handle: "Zeus", name: "Zeus the Second", team: "HLE" });
    expect(await refusal(signedInAs(t, "manager").query(api.admin.playerMoves.playerMoves, COMPETITION))).toMatchObject({ rule: "notAdmin" });
  });
});

// spec/02, First prices; Craig, 23 Dec 2026: the admin's move stands.
describe("the season file loaded again after a player moved team", () => {
  /** Zeus's price in the file, listed with Hanwha Life. */
  const zeusInFile = (data: SeasonFile) => data.prices[0]!.picks.find((pick) => pick.handle === "Zeus")!;

  async function reloading(splits?: number[]) {
    const at = await moving();
    const reload = async (change: (data: SeasonFile) => void = () => {}) => {
      const data = structuredClone(season(splits));
      change(data);
      await at.t.mutation(internal.world.season.loadSeason, { data });
    };
    const his = async () => {
      const rows = await at.t.run((ctx) => ctx.db.query("prices").collect());
      return rows.filter((row) => row.handle === "Zeus").map(({ fromGameweek, team, won }) => ({ fromGameweek, team, won }));
    };
    return { ...at, reload, his };
  }

  /** The file pricing Zeus again from `fromGameweek`, still with Hanwha Life. */
  const pricedAgain = (fromGameweek: number, won: number) => (data: SeasonFile) => {
    data.prices.push({ fromGameweek, picks: [{ ...zeusInFile(data), won }] });
  };

  test("he stays with his new team, however often it is loaded, and the file still sets his price", async () => {
    const { move, reload, his } = await reloading();
    await move("Zeus", "T1");
    await reload();
    await reload((data) => {
      zeusInFile(data).won = m(9);
    });
    expect(await his()).toEqual([{ fromGameweek: 1, team: "T1", won: m(9) }]);
  });

  test("a price the file adds for a later week of that split lists him with his new team", async () => {
    const { move, reload, his } = await reloading();
    await move("Zeus", "T1");
    await reload(pricedAgain(2, m(9)));
    expect((await his())[1]).toEqual({ fromGameweek: 2, team: "T1", won: m(9) });
  });

  test("a later split's price is the file's, team and all", async () => {
    const { move, reload, his } = await reloading([1, 1, 2]);
    // Split 2's fresh prices, from gameweek 3 and Zeus with Hanwha Life, are added to the file after the move.
    await reload((data) => data.prices.splice(1));
    await move("Zeus", "T1");
    await reload();
    expect((await his()).map((row) => row.team)).toEqual(["T1", "HLE"]);
  });

  test("moved twice, he stays with the last team", async () => {
    const { move, reload, his } = await reloading();
    await move("Zeus", "T1");
    await reload();
    await move("Zeus", "KT");
    await reload();
    expect((await his()).map((row) => row.team)).toEqual(["KT"]);
  });

  test("before the season opens, a moved player the file drops is off sale", async () => {
    const { move, reload, his } = await reloading();
    await move("Zeus", "T1");
    await reload((data) => {
      data.prices[0]!.picks = data.prices[0]!.picks.filter((pick) => pick.handle !== "Zeus");
    });
    expect(await his()).toEqual([]);
  });

  test("once the season has opened, a moved player the file drops is kept, with one admin alert", async () => {
    const { t, move, pass, reload, his } = await reloading();
    await move("Zeus", "T1");
    await pass(1);
    const dropped = (data: SeasonFile) => {
      data.prices[0]!.picks = data.prices[0]!.picks.filter((pick) => pick.handle !== "Zeus");
    };
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    await reload(dropped);
    await reload(dropped);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect((await his()).map((row) => row.team)).toEqual(["T1"]);
    const alerts = await t.run((ctx) => ctx.db.query("alerts").collect());
    expect(alerts.map((alert) => alert.kind)).toEqual(["priceKept"]);
    expect(alerts[0]!.message).toContain("player:Zeus's price from gameweek 1");
  });
});
