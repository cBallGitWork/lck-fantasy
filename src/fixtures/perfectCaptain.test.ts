// @vitest-environment node
// The Captain is never the coach (spec/04), so Perfect game's isn't either, even when the coach tops the week.
import { expect, test, vi } from "vitest";
import { PERFECT_GAMES } from "./squads";

/** Every coach's week here: over any player's. */
const COACH_WEEK = vi.hoisted(() => 90);

vi.mock("./players", async (actual) => {
  const players = await actual<typeof import("./players")>();
  const coaches = new Set(players.EVERYONE.filter((p) => p.role === "coach").map((p) => p.name));
  return { ...players, weekPointsOf: (name: string, week: number) => (coaches.has(name) ? COACH_WEEK : players.weekPointsOf(name, week)) };
});

test("with a coach on the week's most points, the C goes to the best player, and the coach's points aren't multiplied", () => {
  expect(PERFECT_GAMES.size).toBeGreaterThan(0);
  for (const seven of PERFECT_GAMES.values()) {
    const captains = seven.filter((p) => p.captain);
    expect(captains.map((p) => p.role)).not.toContain("coach");
    expect(captains).toHaveLength(1);
    expect(seven.find((p) => p.role === "coach")?.points).toBe(COACH_WEEK);
    const players = seven.filter((p) => p.role !== "coach").map((p) => p.raw ?? p.points);
    expect(captains[0]?.raw).toBe(Math.max(...players));
  }
});
