// @vitest-environment node
import { expect, test } from "vitest";
import { PATHS } from "../../paths";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { MY_WEEK3 } from "../../fixtures/week3";
import { LATEST_WEEK, POINTS_FIXTURE, POINTS_WEEKS } from "./fixtures";
import { weekOf } from "./index";
import { PointsPage } from "./PointsPage";
import { WORDS } from "./words";

// Points' weeks: the made-up weeks' sums, each week's address, the keys that step between them, and a final week.

test("the fixture's total is its starters' points: 94, the Captain's 25 among them, as the shared Week 3 gives them", () => {
  const { starters, total } = POINTS_FIXTURE;
  expect(total).toBe(MY_WEEK3.liveTotal);
  expect(starters.map((p) => p.points)).toEqual([14, 14, 25, 14, 9, 8, 10]);
  expect(Object.fromEntries(starters.map((p) => [p.cardId, p.points]))).toEqual(MY_WEEK3.live);
  const faker = starters.find((p) => p.mark === "C");
  expect(faker?.captain).toEqual({ before: 17, by: 1.5, average: 19 });
});

const week = (n: number) => {
  const data = POINTS_WEEKS.get(n);
  if (!data) throw new Error(`No Week ${n}`);
  return data;
};

test("‹ › are keys by the router: Week 1's ‹ is off, the latest's › is off, each other links its week", () => {
  expect([...POINTS_WEEKS.keys()]).toEqual([1, 2, 3]);
  expect(LATEST_WEEK).toBe(3);
  const head = (n: number) => html(<PointsPage data={week(n)} />).split('class="points__status"')[0] ?? "";
  expect(head(3)).toContain("week-step--quiet");
  expect(head(1)).toContain('<button type="button" class="week-arrow key-off" aria-label="Previous week" disabled="">‹</button>');
  expect(head(1)).toContain('href="/points/2"');
  expect(head(2)).toContain('href="/points/1"');
  expect(head(2)).toContain('href="/points/3"');
  expect(head(3)).toContain('href="/points/2"');
  expect(head(3)).toContain('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">›</button>');
});

test("a path names its week: /points the latest, /points/2 Week 2, anything else no week", () => {
  expect(weekOf(undefined)).toBe(3);
  expect(weekOf("2")).toBe(2);
  for (const bad of ["0", "4", "02x", "two", ""]) expect(weekOf(bad)).toBeUndefined();
});

// spec/12, Points (Craig, 9 Dec 2026): a week that doesn't exist says so, with a link to the latest.
test("an address for a week that doesn't exist says so, with Week 3 › to the latest", async () => {
  const out = await htmlAt("/points/9");
  expect(plain(out)).toContain(WORDS.noWeek);
  expect(out).toMatch(new RegExp(`<a [^>]*href="${PATHS.points}"[^>]*>Week 3 ›</a>`));
});

test("a final week says Final once, under the total (Craig, 16 Nov 2026): no Not final, no Live, no live game", () => {
  for (const n of [1, 2]) {
    const data = week(n);
    expect(data.final).toBe(true);
    const out = text(<PointsPage data={data} />);
    expect(out).toContain(`Split 1 Week ${n}`);
    expect(out.match(/Final/g)).toHaveLength(1);
    // On the filled chip, in capitals by its type (What binds 2).
    expect(html(<PointsPage data={data} />)).toContain('<span class="tag tag--chip">Final</span>');
    expect(out).not.toMatch(/Not final|· final|Watch/);
    // Only the top bar's Live item.
    expect(out.match(/Live/g)).toHaveLength(1);
  }
});

test("Weeks 1 and 2 add up: each total its starters', the Captain's ×1.5 rounded down; three Stars, the Flop and three Killers, each three by points", () => {
  const w1 = week(1);
  expect(w1.starters.map((p) => p.points)).toEqual([15, 14, 27, 16, 9, 6, 9]);
  expect(w1.total).toBe(96);
  expect(w1.yourWeek.map((p) => `${p.label} ${p.name} ${p.points}`)).toEqual([
    "Star Faker 27",
    "Star Zeus 15",
    "Star Canyon 14",
    "Flop Siwoo 6",
    "Killer Keria 23",
    "Killer Chovy 20",
    "Killer Peyz 18",
  ]);
  const w2 = week(2);
  expect(w2.starters.map((p) => p.points)).toEqual([15, 15, 30, 15, 9, 13, 15]);
  expect(w2.total).toBe(112);
  expect(w2.yourWeek.map((p) => `${p.label} ${p.name} ${p.points}`)).toEqual([
    "Star Faker 30",
    "Star kkOma 15",
    "Star Siwoo 13",
    "Flop Delight 9",
    "Killer Keria 22",
    "Killer Chovy 19",
    "Killer Peyz 18",
  ]);
  // A final week: Weeks 1 and 2 have no lines, so the rows show W or L and points.
  const out = text(<PointsPage view="slots" data={w2} />).split("Full card ›")[0]!;
  expect(out).toContain("T1 Faker MidCCaptain");
  const coach = text(<PointsPage view="slots" data={w2} open="kkOma" />).split("T1 kkOma CoachFull card ›")[1]!;
  expectInOrder(coach, ["15", "v DNS › W 2–07", "GameScoredPts", "G1W2", "G2W2", "Series win+3", "v BFX › W 2–18", "G1W2", "G2L0", "G3W3", "Series win+3", "Bench"]);
});
