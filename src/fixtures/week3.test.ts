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
  perfectScoreIn,
  PICK_TEAM_AT,
  PICK_TEAM_SQUAD,
  POINTS_SQUAD,
  seriesPoints,
  seriesPointsIn,
  seriesPointsOf,
  statsOf,
  weekPointsOf,
  WEEK_FIGURES,
  WEEK4_DEADLINE,
} from "./week3";

test("a series counts its best two games and a coach's result; the Captain's ×1.5 rounds down, a minus towards zero", () => {
  expect(seriesPoints([5, 2, 7])).toBe(12);
  expect(seriesPoints([2, 0, 3], 3)).toBe(8);
  expect([captained(9), captained(17), captained(-3)]).toEqual([13, 25, -4]);
});

test("Faker's Week 3 is one set of games: Points, Live and his card's History agree", () => {
  const faker = POINTS_SQUAD.find((p) => p.name === "Faker");
  if (!faker) throw new Error("No Faker");
  expect(livePointsOf("faker")).toBe(25);
  // History lists the series played; T1 v DK, still live, is not one yet.
  const history = playedBy(FAKER_SEASON).filter((s) => s.week === 3);
  expect(history.map((s) => [s.id, s.points])).toEqual([["w3-wed-1", 12]]);
  expect(seriesPointsOf(faker)).toEqual([
    { id: "w3-wed-1", points: 12 },
    { id: "w3-sat-2", points: 5 },
  ]);
});

test("no manager's week beats the Perfect score, Highest's included", () => {
  for (const [week, { highest }] of WEEK_FIGURES) expect(perfectScoreIn(week), `Week ${week}`).toBeGreaterThanOrEqual(highest);
});

test("Baron Steal FC's week total at the preview's moment: 94 live", () => {
  expect(MY_WEEK3.liveTotal).toBe(94);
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
