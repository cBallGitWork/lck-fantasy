// The scoring tables the game loads, backtested on LCK data before they are used (spec/05-scoring.md:21;
// SC-026): data/lck/season-2027.json's own player, coach and series tables, run with the game's code
// over 2026's series (support/oe2026.ts). Change a table and this report fails until it is looked at
// against spec/05's goals and saved again (`vitest -u`). Solo kills and steals score 0 here, as the
// rows don't hold them, so players read a little low against coaches.
import { describe, expect, test } from "vitest";
import { PLAYER_ROLES, type Role } from "../convex/squads/squad";
import { LCK_2027 } from "../convex/world/season";
import { sum } from "../shared/sum";
import { scored2026 } from "./support/oe2026";

const TABLES = LCK_2027.settings.scoring;
const SEASON = scored2026(TABLES);

/** A pick's season: his series played and points. */
const seasons = SEASON.picks.map((p) => {
  const points = SEASON.scores.filter((s) => s.key === p.key).map((s) => s.points);
  return { ...p, series: points.length, total: sum(points) };
});

/** Each role's regulars, as a manager picks them: the most-played pick of each team in it. */
const regulars = (role: Role) => {
  const best = new Map<string, (typeof seasons)[number]>();
  for (const p of seasons.filter((s) => s.role === role)) if (p.series > (best.get(p.teamId)?.series ?? 0)) best.set(p.teamId, p);
  return [...best.values()];
};

/** A role's points per series, its regulars' together, to one decimal. */
const perSeries = (role: Role) => {
  const picks = regulars(role);
  return Math.round((sum(picks.map((p) => p.total)) / sum(picks.map((p) => p.series))) * 10) / 10;
};

describe("the loaded scoring tables over the LCK's 2026 (spec/05, How it works)", () => {
  test("the report: points per series by role, as saved", () => {
    expect(Object.fromEntries([...PLAYER_ROLES, "coach" as const].map((role) => [role, perSeries(role)]))).toMatchInlineSnapshot(`
      {
        "bot": 5.3,
        "coach": 4.4,
        "jungle": 4.7,
        "mid": 4.8,
        "support": 5.2,
        "top": 4.3,
      }
    `);
  });

  test("the report: the season's top 10 players by team, and each team's series won", () => {
    const top10 = seasons.filter((p) => p.role !== "coach").sort((a, b) => b.total - a.total).slice(0, 10);
    const teamName = (id: string) => SEASON.picks.find((p) => p.key === `coach:${id}`)!.name;
    const byTeam = [...new Set(top10.map((p) => p.teamId))].map((id) => `${teamName(id)}: ${top10.filter((p) => p.teamId === id).length} in the top 10, won ${Math.round(SEASON.teamShares.get(id)![0]! * 100)}% of series`);
    expect(byTeam).toMatchInlineSnapshot(`
      [
        "T1: 2 in the top 10, won 64% of series",
        "Gen.G: 5 in the top 10, won 82% of series",
        "Hanwha Life Esports: 1 in the top 10, won 67% of series",
        "Dplus Kia: 2 in the top 10, won 62% of series",
      ]
    `);
  });
});
