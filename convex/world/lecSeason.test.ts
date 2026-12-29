// data/lec's 2027 season (#376): it loads as a season, each LEC week with series is a gameweek whose
// deadline is 15 minutes before its first series, and every price names one of the LEC's teams.
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { internal } from "../_generated/api";
import { overallSplits } from "../leagues/tables";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027, LEC_2027 } from "./season";
import schedule from "../../data/lec/schedule-2027.json";
import rosters from "../../data/lec/rosters-2027.json";
import lecTeams from "../../data/lec/teams.json";
import { MS_PER_MINUTE } from "../../shared/time";

const DEADLINE_BEFORE_MINUTES = 15;
const codes = new Set(lecTeams.teams.map((t) => t.code));

describe("the LEC's 2027 season in data/lec", () => {
  test("it loads as the LEC's season, in Berlin's time and euros, with the Winter split", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.world.season.loadSeason, { data: LEC_2027 });
    const got = (await t.query(internal.world.season.seasonOf, { competition: "LEC", year: 2027 }))!;
    expect(got.competition).toEqual({ name: "LEC", region: "Europe", timeZone: "Europe/Berlin", currency: "€", weekStartsOn: "Thursday" });
    expect(got.splits).toEqual([{ number: 1, name: "Winter", closedTest: true }]);
    expect(got.gameweeks).toHaveLength(LEC_2027.gameweeks.length);
  });

  test("its Overall stays whole all year, with no Legend and Rise (spec/16, Leagues in the LEC)", () => {
    expect(overallSplits(LEC_2027.settings)).toBe(false);
  });

  test("its Playoffs loosen the team cap to 3 and the budget to €110m, and no stage has unlimited transfers (spec/16; Craig, 21 Dec 2026)", () => {
    expect(LEC_2027.stages!.map((s) => [s.name, s.teamCap, s.budget, s.unlimitedTransfers])).toEqual([
      ["Regular season", 2, 100_000_000, false], ["Playoffs", 3, 110_000_000, false],
    ]);
  });

  test("its live feed reads the LEC's league page, never the LCK's", () => {
    expect(LEC_2027.settings.live.leagueSlug).toBe("lec");
    expect(LEC_2027.settings.live.leagueSlug).not.toBe(LCK_2027.settings.live.leagueSlug);
  });

  test("each week with series is one gameweek, its deadline 15 minutes before its first series", () => {
    const weeks = [...new Set(schedule.series.map((s) => s.week))].sort((a, b) => a - b);
    expect(LEC_2027.gameweeks.map((gw) => gw.number)).toEqual(weeks);
    for (const gw of LEC_2027.gameweeks) {
      const first = Math.min(...schedule.series.filter((s) => s.week === gw.number).map((s) => Date.parse(s.start)));
      expect(Date.parse(gw.deadline)).toBe(first - DEADLINE_BEFORE_MINUTES * MS_PER_MINUTE);
    }
  });

  test("every series is two LEC teams, and each team plays the other nine once", () => {
    for (const s of schedule.series) for (const team of s.teams) expect(codes).toContain(team);
    const pairs = new Set(schedule.series.map((s) => [...s.teams].sort().join(" v ")));
    expect(pairs.size).toBe((codes.size * (codes.size - 1)) / 2);
  });

  test("every rostered player is priced, on an LEC team, with his nationality", () => {
    const picks = LEC_2027.prices[0]!.picks;
    for (const p of rosters.players) {
      expect(codes).toContain(p.team);
      expect(p.nationality).not.toBe("");
      expect(picks.some((pick) => pick.handle === p.handle && pick.team === p.team)).toBe(true);
    }
    for (const code of codes) expect(picks.some((pick) => pick.team === code && pick.role === "coach")).toBe(true);
  });
});
