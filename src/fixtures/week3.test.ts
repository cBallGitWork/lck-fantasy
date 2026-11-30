import { expect, test } from "vitest";
import { sum } from "../parts";
import { playedBy, FAKER_SEASON } from "./t1Season";
import {
  captained,
  countdown,
  countdownText,
  EVERYONE,
  livePointsOf,
  MY_WEEK3,
  NOW,
  PERFECT_GAME,
  PERFECT_GAMES,
  PICK_TEAM_AT,
  PICK_TEAM_SQUAD,
  POINTS_SQUAD,
  rawWeekOf,
  seriesPoints,
  seriesPointsIn,
  seriesPointsOf,
  statsOf,
  TEAM_CAP,
  weekPointsOf,
  WEEK4_DEADLINE,
} from "./week3";

test("a series counts its best two games and a coach's result; the Captain's ×1.5 rounds down, a minus towards zero", () => {
  expect(seriesPoints([5, 2, 7])).toBe(12);
  expect(seriesPoints([2, 0, 3], 3)).toBe(8);
  expect([captained(9), captained(17), captained(-3)]).toEqual([13, 25, -4]);
});

test("Faker's Week 3 is one set of games: Points, Live, his card's History and Perfect game agree", () => {
  const faker = POINTS_SQUAD.find((p) => p.name === "Faker");
  if (!faker) throw new Error("No Faker");
  expect(livePointsOf("faker")).toBe(25);
  expect(MY_WEEK3.down.faker).toBe(18);
  // History lists the series played; T1 v DK, still live, is not one yet.
  const history = playedBy(FAKER_SEASON).filter((s) => s.week === 3);
  expect(history.map((s) => [s.id, s.points])).toEqual([["w3-wed-1", 12]]);
  expect(seriesPointsOf(faker)).toEqual([
    { id: "w3-wed-1", points: 12 },
    { id: "w3-sat-2", points: 5 },
  ]);
  expect(PERFECT_GAME.find((p) => p.name === "Faker")).toMatchObject({ points: rawWeekOf(faker), line: "v HLE 12 · v DK 5" });
});

test("each perfect game is a real best: its Captain tops every week, no one left out beats a pick, and the cap holds", () => {
  for (const [week, seven] of PERFECT_GAMES) {
    const captain = seven.find((p) => p.captain);
    for (const p of seven) if (!p.captain) expect(p.points, `Week ${week} ${p.name}`).toBeLessThanOrEqual(captain?.raw ?? 0);
    for (const team of new Set(seven.map((p) => p.team))) expect(seven.filter((p) => p.team === team).length).toBeLessThanOrEqual(TEAM_CAP);
    const picked = new Set(seven.map((p) => p.name));
    // Swapping any pick for someone of his role, from a team with room, never scores more.
    for (const p of seven) {
      const raw = p.raw ?? p.points;
      const room = (team: string) => seven.filter((o) => o.team === team && o.name !== p.name).length < TEAM_CAP;
      const better = EVERYONE.filter((o) => !picked.has(o.name) && (p.slot === "flex" ? o.role !== "coach" : o.role === p.role) && room(o.team));
      for (const o of better) expect(weekPointsOf(o.name, week), `Week ${week}: ${o.name} for ${p.name}`).toBeLessThanOrEqual(raw);
    }
  }
});

test("Baron Steal FC's week totals at the preview's moment: 94 live, 82 with the feed down", () => {
  expect([MY_WEEK3.liveTotal, MY_WEEK3.downTotal]).toEqual([94, 82]);
});

test("one clock: every deadline counts down from the preview's moment", () => {
  expect(WEEK4_DEADLINE.countdown).toBe("3d 19h 35m");
  expect(countdownText(countdown(NOW, WEEK4_DEADLINE.at))).toBe(WEEK4_DEADLINE.countdown);
  expect(() => countdown(WEEK4_DEADLINE.at, PICK_TEAM_AT)).toThrow();
});

test("the squad's prices, form and season are Stats'; a squad member's season is his games", () => {
  for (const p of PICK_TEAM_SQUAD) expect(p.priceM, p.name).toBe(statsOf(p.name).priceM);
  expect(PICK_TEAM_SQUAD.find((p) => p.name === "Siwoo")?.priceM).toBe(11.5);
  for (const p of POINTS_SQUAD) expect(statsOf(p.name).points, p.name).toBe(sum([1, 2, 3].map((w) => weekPointsOf(p.name, w))));
});

test("everyone's season is his series added up, and a series no one played has no points", () => {
  for (const p of EVERYONE) expect(sum([1, 2, 3].map((w) => weekPointsOf(p.name, w))), p.name).toBe(p.points);
  expect(seriesPointsIn("Faker", "w3-sun-1")).toBeUndefined();
});
