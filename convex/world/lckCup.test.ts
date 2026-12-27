// data/lck's 2027 LCK Cup (#741): January's closed test, the LCK region's own split with its own
// buffs and stages, its first prices the formula's on the 2027 rosters (spec/10, The road to launch).
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import { groupedSplits } from "../leagues/tables";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "./season";
import rosters from "../../data/lck/rosters-2027.json";
import lckTeams from "../../data/lck/teams.json";

const CUP = LCK_2027.splits.find((split) => split.name === "LCK Cup")!;
const codes = new Set(lckTeams.teams.map((t) => t.code));

describe("the LCK Cup in data/lck's 2027 season", () => {
  test("it loads as the season's first split, a closed test, with its stages and gameweeks", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: LCK_2027 });
    const got = (await t.query(internal.world.season.seasonOf, { competition: "LCK", year: 2027 }))!;
    expect(got.splits).toEqual([{ number: 1, name: "LCK Cup", closedTest: true }, { number: 2, name: "Split 1" }]);
    expect(got.stages!.filter((stage) => stage.split === CUP.number).map(({ name }) => name)).toEqual(["Groups", "Play-In", "Playoffs"]);
    expect(got.gameweeks.filter((gameweek) => gameweek.split === CUP.number)).toHaveLength(LCK_2027.gameweeks.length);
  });

  test("its groups, Super Week included, run on the normal rules; its play-in and playoffs are knockouts: 3 a team, ₩110m, ordinary transfers (spec/10, Knockouts; spec/03)", () => {
    expect(LCK_2027.stages!.map((s) => [s.name, s.split, s.teamCap, s.budget, s.unlimitedTransfers])).toEqual([
      ["Groups", CUP.number, 2, 100_000_000, false],
      ["Play-In", CUP.number, 3, 110_000_000, false],
      ["Playoffs", CUP.number, 3, 110_000_000, false],
    ]);
  });

  test("every gameweek is one of the Cup's stages, its deadline 15 minutes before its first series", () => {
    const stages = new Set(LCK_2027.stages!.filter((stage) => stage.split === CUP.number).map(({ name }) => name));
    for (const gameweek of LCK_2027.gameweeks) expect(stages).toContain(gameweek.stage);
    expect(LCK_2027.settings.deadlineMinutesBefore).toBe(15);
  });

  test("its buffs are its own: each counts per split, so the Cup's never carry into Split 1 (spec/10)", () => {
    for (const buff of LCK_2027.settings.buffs) expect(buff.perSplit).toBeGreaterThan(0);
  });

  test("it never makes Legend and Rise: Split 1's table makes Split 2's groups (spec/08)", () => {
    const split2 = { ...LCK_2027, splits: [...LCK_2027.splits, { number: 3, name: "Split 2" }] };
    expect(groupedSplits(LCK_2027)).toBeNull();
    expect(groupedSplits(split2)).toEqual({ from: 2, grouped: 3 });
  });

  test("sign-up is by invite only, as January's test is (spec/10, The road to launch, step 2)", () => {
    expect(LCK_2027.settings.signUpOpen).toBe(false);
  });

  test("every rostered player and each team's coach is priced from the Cup's first gameweek (spec/02)", () => {
    const first = LCK_2027.gameweeks.find((gameweek) => gameweek.split === CUP.number)!.number;
    const picks = LCK_2027.prices.find((row) => row.fromGameweek === first)!.picks;
    for (const p of rosters.players) {
      expect(codes).toContain(p.team);
      expect(picks.some((pick) => pick.handle === p.handle && pick.team === p.team)).toBe(true);
    }
    for (const code of codes) expect(picks.some((pick) => pick.team === code && pick.role === "coach")).toBe(true);
  });
});
