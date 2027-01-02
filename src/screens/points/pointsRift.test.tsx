// @vitest-environment node
import { expect, test } from "vitest";
import { expectInOrder, html, plain, text } from "../../testing/render";
import { POINTS_FIXTURE, POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { STATES } from "./states";
import type { PointsData, PointsSeries } from "./types";

// Rift view (approved/points/, What binds 17 to 30), at a desk's width; a phone's is pointsPhone.test.tsx.

const FINAL = POINTS_WEEKS.get(2)!;
const stateOf = (state: keyof typeof STATES): PointsData => ({ ...FINAL, ...STATES[state](FINAL) });
const rift = (data: PointsData, open?: string) => html(<PointsPage data={data} open={open} />).split('class="points__board"')[1]!;
const tiles = (out: string) => out.split("<li ").slice(1).map((tile) => tile.split("</li>")[0]!);
const tileOf = (out: string, name: string) => tiles(out).find((tile) => plain(`<li ${tile}`).includes(name))!;

test("the page opens on the Rift, each starter a key at his place with his total over his week's opponents; no bench player on it", () => {
  const out = rift(FINAL);
  expect(out).toContain("rift-map");
  expect(tiles(out)).toHaveLength(FINAL.starters.length);
  expect(out.match(/class="week-rift__key key-bare"/g)).toHaveLength(FINAL.starters.length);
  expect(plain(`<li ${tileOf(out, "Zeus")}`)).toMatch(/^TopHLE Zeus15 v NS, DK$/);
  for (const { name } of FINAL.bench) expect(tiles(out).join()).not.toContain(name);
});

test("the Captain's tile alone is framed before any tap; a tap frames that player and shows his week, and nobody is lowered", () => {
  const out = rift(FINAL);
  expect(out.match(/week-rift__tile--tapped/g)).toHaveLength(1);
  expect(tileOf(out, "Faker")).toMatch(/week-rift__tile--tapped.*aria-pressed="true"/);
  expect(tileOf(out, "Faker")).toContain("captain-mark");
  const zeus = rift(FINAL, "Zeus");
  expect(zeus.match(/week-rift__tile--tapped/g)).toHaveLength(1);
  expect(tileOf(zeus, "Zeus")).toContain('aria-pressed="true"');
  expect(zeus).toContain('aria-label="HLE Zeus"');
});

test("beside the Rift the bench on its band; at the page's side the Captain's week, a series a block", () => {
  const out = rift(POINTS_FIXTURE);
  expect(out).toContain('id="points-bench" class="section-head display-face band points__bench-band"');
  expectInOrder(plain(out.split("points__rift-bench")[1]!), [
    "Bench",
    "1 · Mid KT Bdd Didn't play —",
    "2 · Jungle KT Cuzz 13/01 v GEN L 0–2 · 15/01 v BFX W 2–1 9",
    "Week 3 series",
    "T1 Faker Mid25",
    "CCaptain ›17 × 1.5 = 25Full card ›",
    "Wed 13 Janv HLE › W 2–112",
    "G1WAzir 6/1/9",
    "Sat 16 Janv DK ›Live 1–05",
    "G1WOrianna",
    "Leagues",
  ]);
});

test("a starter who had no game says so on his tile, in place of two dashes", () => {
  const starters = FINAL.starters.map((p) => (p.name === "Zeus" ? { ...p, points: undefined, satOut: true, series: [] } : p));
  expect(plain(`<li ${tileOf(rift({ ...FINAL, starters }), "Zeus")}`)).toMatch(/^TopHLE ZeusDidn't play$/);
});

test("any player but the Captain has Full card alone on the line under his head; a coach has no K D A, and Series win under his games", () => {
  const zeus = plain(rift(FINAL, "Zeus"));
  expectInOrder(zeus, ["HLE Zeus Top15Full card ›"]);
  expect(zeus.split("HLE Zeus Top15")[1]).not.toContain("×");
  const coach = plain(rift(FINAL, "kkOma")).split("T1 kkOma Coach")[1]!;
  expect(coach).not.toContain("K D A");
  expect(coach.match(/Series win\+3/g)).toHaveLength(2);
});

test("a live tile says Live by its total; one with a series to come says who, and one with none a dash (Craig, 24 Dec 2026)", () => {
  const live = rift(POINTS_FIXTURE);
  expect(plain(`<li ${tileOf(live, "Faker")}`)).toContain("25 Live v HLE, DK");
  expect(tileOf(live, "Zeus")).not.toContain("live-mark");
  const coming: PointsSeries = { id: "w3-sun-9", day: "Sun", opponent: "GEN", state: "next", local: "8:00am" };
  const next = { ...POINTS_FIXTURE, starters: POINTS_FIXTURE.starters.map((p) => (p.name === "Zeus" ? { ...p, series: [coming] } : p)) };
  expect(plain(`<li ${tileOf(rift(next), "Zeus")}`)).toContain("14, v GEN v GEN");
  const none = { ...POINTS_FIXTURE, starters: POINTS_FIXTURE.starters.map((p) => (p.name === "Zeus" ? { ...p, points: undefined, series: [] } : p)) };
  expect(plain(`<li ${tileOf(rift(none), "Zeus")}`)).toContain("Zeus— —");
});

test("a bench player tapped has his cell framed, and every figure of his is quiet while his points don't count", () => {
  const out = rift(POINTS_FIXTURE, "Cuzz");
  expect(out).not.toContain("week-rift__tile--tapped");
  expect(out.match(/bench-row--tapped/g)).toHaveLength(1);
  expect(out).toContain("points__card--off");
  expect(out).toContain('<b class="points__sum-total display-face num points__off">9</b>');
  // With no games his week is his head alone.
  const bdd = rift(POINTS_FIXTURE, "Bdd").split("points__card--side")[1]!.split("points__leagues")[0]!;
  expect(plain(`<i ${bdd}`)).toContain("KT Bdd MidDidn't play—Full card ›");
  expect(bdd).not.toContain("points__series");
});

test("an auto-sub stands in the slot he fills and the starter he replaced takes his bench place, both with the mark", () => {
  const data = stateOf("sub");
  const off = FINAL.starters.find(({ slot }) => slot === "flex")!.name;
  const on = FINAL.bench.at(-1)!.name;
  const out = rift(data);
  expect(out.match(/aria-label="Auto-sub"/g)).toHaveLength(2);
  expect(tileOf(out, on)).toContain('aria-label="Auto-sub"');
  expect(plain(`<li ${tileOf(out, on)}`)).toMatch(/^Flex/);
  const bench = out.split('class="points__bench-cells"')[1]!.split("points__series-panel")[0]!;
  expect(bench).not.toContain(on);
  expect(plain(`<i>${bench}`)).toMatch(new RegExp(`${off} Didn't play —`));
  // List view marks the same two.
  expect(html(<PointsPage view="slots" data={data} />).match(/aria-label="Auto-sub"/g)).toHaveLength(2);
});

test("under Double Captain both Captains wear the C and the working is × 2; a third series is a third block", () => {
  const double = rift(stateOf("double"), "Faker");
  expect(tiles(double).filter((tile) => tile.includes("captain-mark"))).toHaveLength(2);
  expect(plain(double)).toContain("20 × 2");
  expect(rift(stateOf("three")).match(/class="points__series"/g)).toHaveLength(3);
});

test("a points hit is beside the total, under Final, and a week with no team saved keeps its empty rows in either view", () => {
  expectInOrder(text(<PointsPage data={stateOf("hit")} />), ["Highest", "Final", "−6 pts 1 extra transfer", "Week 2 lineup"]);
  for (const view of ["rift", "slots"] as const) {
    const out = html(<PointsPage view={view} data={stateOf("missed")} />);
    expect(out.match(/squad-table__row--shut/g)).toHaveLength(9);
    expect(out).not.toContain("rift-map");
  }
});
