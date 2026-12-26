// @vitest-environment node
import { expect, test } from "vitest";
import { expectInOrder, html, plain, text } from "../../testing/render";
import { POINTS_FIXTURE } from "./fixtures";
import { PointsPage } from "./PointsPage";

// The coach's and the bench's weeks at the page's side (approved/points/, Drawn before the reskin: 1440-coach.png, 1440-bench.png; spec/12, Points).

/** The tapped player's week as the desk shows it, from its section to Leagues. */
const week = (out: string) => (out.split("points__card--side")[1] ?? "").split("points__leagues")[0] ?? "";

test("the Coach's week (1440-coach.png): his lines, no champion and no K D A, each series' result its own row under its games, no C, and his coach card", () => {
  const coach = <PointsPage view="slots" data={POINTS_FIXTURE} open="kkOma" />;
  expect(html(coach)).toContain('href="/coach/kkoma?from=points"');
  const out = plain(week(html(coach)));
  expect(out).not.toMatch(/Captain|K D A/);
  expectInOrder(out, [
    "T1 kkOma Coach10Full card ›",
    "Wedv HLE › W 2–18",
    "G1WFirst tower · Most drakes2",
    "G2L0",
    "G3WFirst tower · Most drakes · Most barons3",
    "Series win+3",
    "Satv DK ›Live 1–02",
    "G1WFirst tower · Most barons2",
    "G2Live14:20 0",
  ]);
});

test("a coach's lost series ends with Series loss −1, and the live one with no row", () => {
  const coach = POINTS_FIXTURE.starters.find((p) => p.role === "coach");
  if (!coach) throw new Error("No coach");
  const lost = { ...coach, series: coach.series.map((s, i) => (i === 0 ? { ...s, score: [1, 2] as const, coachResult: -1 } : s)) };
  const data = { ...POINTS_FIXTURE, starters: POINTS_FIXTURE.starters.map((p) => (p === coach ? lost : p)) };
  const out = plain(week(html(<PointsPage view="slots" data={data} open="kkOma" />)));
  expectInOrder(out, ["Wedv HLE › L 1–2", "G3", "Series loss−1", "Satv DK ›Live 1–0", "G2Live14:20 0"]);
  expect(out.match(/Series (win|loss)/g)).toHaveLength(1);
});

test("both bench rows are keys, the one who didn't play too, each the short slot laid on its side with its order", () => {
  const bench = html(<PointsPage view="slots" data={POINTS_FIXTURE} />).split('class="slot-bench"')[1]!.split("points__series-panel")[0]!;
  expect(bench.match(/role="button"/g)).toHaveLength(2);
  expect(bench.match(/starter-slot--bench/g)).toHaveLength(2);
  expect(bench.match(/starter-slot--noted/g)).toHaveLength(1);
  expectInOrder(plain(bench), ["Bench", "1 · MidKT BddDidn't play—", "2 · JungleKT Cuzz9"]);
});

test("a bench player's points are quiet on his row and in his week, where they don't count with no auto-sub; every game of his is quiet too", () => {
  const cuzz = html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Cuzz" />);
  const body = week(cuzz);
  expect(plain(body)).toContain("KT Cuzz Jungle9Full card ›Wedv GEN › L 0–21G1");
  expect(body).toContain('<b class="points__sum-total num points__off">9</b>');
  // At the page's side the whole week is quiet; his row's on a phone quiets each game.
  expect(cuzz).toContain("points__card--side points__card--off");
  expect(cuzz.split("points__card--row")[1]!.split("points__card--side")[0]!.match(/points__game--dropped/g)).toHaveLength(5);
  expect(cuzz.split('class="slot-bench"')[1]).toContain('<span class="points__off num">9</span>');
});

test("a bench player with no games (1440-bench.png): his head, Didn't play and a dash, Full card, and no series", () => {
  const body = week(html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Bdd" />));
  expectInOrder(plain(body), ["KT Bdd Mid", "Didn't play", "—", "Full card ›"]);
  expect(plain(body)).not.toMatch(/Game|v [A-Z]+/);
  expect(body).not.toContain("points__series");
  // On a phone his row opens on Full card alone.
  expect(text(<PointsPage view="slots" data={POINTS_FIXTURE} open="Bdd" />)).toContain("1 · MidKT BddDidn't play—Full card2 · Jungle");
});
