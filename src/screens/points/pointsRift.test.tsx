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
const board = (out: string) => out.split('class="points__board"')[1]!.split('class="points__columns"')[0]!;
const rift = (data: PointsData, open?: string) => board(html(<PointsPage data={data} open={open} />));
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

test("beside the Rift: the Captain's week, a series a block with the heads over its games said once, then Bench on its band", () => {
  const out = rift(POINTS_FIXTURE).split('class="points__beside-rift"')[1]!;
  expectInOrder(plain(out), [
    "T1 Faker Mid17 × 1.525Captains averaged 19",
    "CCaptainFull card ›",
    "Wedv HLE › W 2–112",
    "GameK D AScoredPts",
    "G1WAzir 6/1/9",
    "Satv DK ›Live 1–05",
    "G1WOrianna",
    "Bench",
    "1 Mid KT Bdd Didn't play —",
    "2 Jungle KT Cuzz",
  ]);
  expect(plain(out).match(/K D A/g)).toHaveLength(1);
  expect(out).toContain('id="points-bench" class="section-head band points__bench-band"');
});

test("any player but the Captain has Full card in his head and no Captain row; a coach has no K D A, and Series win under his games", () => {
  const zeus = plain(rift(FINAL, "Zeus"));
  expectInOrder(zeus, ["HLE Zeus TopFull card ›15"]);
  expect(zeus.split("HLE Zeus TopFull card")[1]).not.toMatch(/×|Captains averaged/);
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
  expect(out.match(/points__bench-cell--tapped/g)).toHaveLength(1);
  expect(out).toContain("points__card--off");
  expect(out).toContain('<b class="points__sum-total num points__off">9</b>');
  // With no games his week is his head alone.
  const bdd = rift(POINTS_FIXTURE, "Bdd").split("points__card--rift")[1]!.split("points__rift-bench")[0]!;
  expect(plain(`<i ${bdd}`)).toContain("Full card ›Didn't play—");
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
  const bench = out.split('class="points__bench-cells"')[1]!;
  expect(bench).not.toContain(on);
  expect(plain(`<i>${bench}`)).toMatch(new RegExp(`${off} Didn't play —`));
  // Slots view marks the same two.
  expect(html(<PointsPage view="slots" data={data} />).match(/aria-label="Auto-sub"/g)).toHaveLength(2);
});

test("under Double Captain both Captains wear the C and the working is × 2; a third series is a third block", () => {
  const double = rift(stateOf("double"), "Faker");
  expect(tiles(double).filter((tile) => tile.includes("captain-mark"))).toHaveLength(2);
  expect(plain(double)).toContain("20 × 2");
  expect(rift(stateOf("three")).match(/points__series--block/g)).toHaveLength(3);
});

test("a points hit is one line under Final, and a week with no team saved keeps its empty slots in either view", () => {
  expectInOrder(text(<PointsPage data={stateOf("hit")} />), ["Final", "−6 pts · 1 extra transfer", "Highest"]);
  for (const view of ["rift", "slots"] as const) {
    const out = html(<PointsPage view={view} data={stateOf("missed")} />);
    expect(out.match(/empty-slot--shut/g)).toHaveLength(9);
    expect(out).not.toContain("rift-map");
  }
});
