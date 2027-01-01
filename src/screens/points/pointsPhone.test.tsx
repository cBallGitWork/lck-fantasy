// @vitest-environment node
import { expect, test, vi } from "vitest";
import { expectInOrder, html, plain } from "../../testing/render";
import { POINTS_FIXTURE, POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { SeriesFold } from "./PointsSeries";

// Points on a phone (approved/points/, What binds 12 to 15, 21 and 22).
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true }));

const FINAL = POINTS_WEEKS.get(2)!;

test("Rift view: the total by the page's name, Rift | List, the three figures, the Rift and the bench, Your week and the series shut, his week with each series shut and Full card, then Leagues with Overall", () => {
  const out = html(<PointsPage data={FINAL} />);
  expectInOrder(plain(out), ["Points", "LCK Cup Week 2", "RiftList", "Average", "Highest", "Perfect score", "112", "HLE Zeus15", "Bench", "Week 2 series", "Your week", "T1 Faker Mid30", "CCaptain ›20 × 1.5", "Wed 6 Janv DNS", "Fri 8 Janv BFX", "Full card", "Leagues", "Overall", "pts to"]);
  expect(out.match(/class="tier-crest /g)).toHaveLength(1);
  expect(out.match(/points__series-head--opens key-bare" aria-expanded="false"/g)).toHaveLength(2);
  expect(out.match(/class="fold__key key-bare" aria-expanded="false"/g)).toHaveLength(2);
  // No opponents and no role names but Flex's and Coach's, said for a screen reader beside their icons.
  expect(out).not.toContain("week-rift__against");
  expect(out.match(/week-rift__named-icon/g)).toHaveLength(2);
});

test("a series' row opens its games on a tap, and says which it is", () => {
  const s = FINAL.starters.find((p) => p.mark === "C")!.series[0]!;
  const fold = (open: boolean) => <SeriesFold s={s} coach={false} open={open} onToggle={() => {}} />;
  expect(html(fold(false))).toMatch(/aria-expanded="false".*hidden=""/);
  expect(html(fold(true))).toContain('aria-expanded="true"');
  expect(html(fold(true))).not.toContain('hidden=""');
});

test("a phone keeps the live game in the head, where the Rift has no band", () => {
  const head = plain(html(<PointsPage data={POINTS_FIXTURE} />).split(' points__work')[0]!);
  expectInOrder(head, ["Not final", "Live", "T1 v DK, game 2", "Watch ›"]);
});

test("List view: Overall is in Leagues, under the bench, and a bench player's week opens under his own row", () => {
  const shut = html(<PointsPage view="slots" data={FINAL} />);
  expectInOrder(plain(shut), ["Average", "Perfect score", "TopHLE Zeus", "Bench", "1 · Mid", "KT Bdd", "2 · Jungle", "KT Cuzz", "Overall"]);
  const bench = html(<PointsPage view="slots" data={FINAL} open="Bdd" />).split('class="slot-bench"')[1]!;
  expect(bench).toMatch(/starter-slot--bench[^"]*starter-slot--open"[^>]*aria-expanded="true"/);
  expectInOrder(plain(`<i>${bench}`), ["KT Bdd", "Full card", "KT Cuzz"]);
});

test("Rift view's bench is List view's rows: the tapped one framed, his week under the Rift and not under his row", () => {
  const out = html(<PointsPage data={FINAL} open="Bdd" />);
  const bench = out.split('class="points__bench-cells"')[1]!.split("points__series-panel")[0]!;
  expect(out).not.toContain("rift-bench-row");
  expect(bench.match(/starter-slot--bench/g)).toHaveLength(2);
  expect(bench).toMatch(/starter-slot--bench starter-slot--tapped[^"]*"[^>]*aria-pressed="true"/);
  expect(bench).not.toMatch(/aria-expanded|Full card/);
});

const PICTURE = <PointsPage view="slots" data={POINTS_FIXTURE} />;

test("a phone's rows arrive closed, each ending in its arrow; a tapped row is open with his week under it, the desk's still at the side", () => {
  const closed = html(PICTURE);
  expect(closed.match(/starter-slot--closed/g)).toHaveLength(9);
  expect(closed.match(/class="starter-slot [^>]*aria-expanded="false"/g)).toHaveLength(9);
  expect(closed).not.toContain('aria-expanded="true"');
  expect(closed).not.toContain("starter-slot--open");
  expect(closed).not.toContain("points__card--row");
  expect(closed.match(/class="row-arrow starter-slot__arrow"/g)).toHaveLength(9);
  const open = html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Faker" />);
  expect(open.match(/starter-slot--open/g)).toHaveLength(1);
  expect(open).toMatch(/starter-slot--open[^"]*"[^>]*aria-expanded="true"[^>]*>.*?Faker/);
  expect(open.match(/aria-expanded="true"/g)).toHaveLength(1);
  expect(open.match(/points__card--row/g)).toHaveLength(1);
  expect(open.match(/points__card--side/g)).toHaveLength(1);
  // Under his own row, before the next slot: the Captain's line, each series, then Full card across the foot.
  expectInOrder(plain(open.split("points__card--row")[1]!.split("points__card--side")[0]!), ["CCaptain ›17 × 1.5", "Wed 13 Janv HLE", "Sat 16 Janv DK", "Full card", "Bot"]);
});

test("a phone's row: his total, on his role's line the Captain's sum and Live, and each series of his week with how it ended", () => {
  const out = plain(html(PICTURE));
  expectInOrder(out, ["Top", "HLE Zeus", "13/01", "T1", "L 1–2", "16/01", "GEN", "L 1–2", "Mid", "T1 Faker", "17 × 1.5", "Live", "13/01", "HLE", "W 2–1", "16/01", "DK", "1–0", "Bot"]);
  // A bench player who didn't play opens on Full card alone, and one whose points don't count has every game quiet.
  expect(plain(html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Bdd" />))).toContain("KT BddDidn't play—Full card2 · Jungle");
  const cuzz = html(<PointsPage view="slots" data={POINTS_FIXTURE} open="Cuzz" />);
  expect(cuzz.split("points__card--row")[1]!.split("points__card--side")[0]!.match(/points__game--dropped/g)).toHaveLength(5);
});
