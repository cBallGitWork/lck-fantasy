// @vitest-environment node
import { expect, test, vi } from "vitest";
import { expectInOrder, html, plain } from "../../testing/render";
import { POINTS_FIXTURE, POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { SeriesFold } from "./PointsSeries";

// Points on a phone (approved/points/, What binds 12 to 15, 21 and 22).
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true }));

const FINAL = POINTS_WEEKS.get(2)!;

test("Rift view: the total by the page's name, Rift | Slots, the three figures, the Rift and the bench, Your week and the series shut, his week with each series shut and Full card, then Leagues with Overall", () => {
  const out = html(<PointsPage data={FINAL} />);
  expectInOrder(plain(out), ["Points", "LCK Cup Week 2", "RiftSlots", "Average", "Highest", "Perfect score", "112", "HLE Zeus15", "Bench", "Week 2 series", "Your week", "T1 Faker Mid30", "CCaptain20 × 1.5", "Wedv DNS", "Friv BFX", "Full card", "Leagues", "Overall", "pts to"]);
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
  const head = plain(html(<PointsPage data={POINTS_FIXTURE} />).split('class="points__work')[0]!);
  expectInOrder(head, ["Not final", "Live", "T1 v DK, game 2", "Watch ›"]);
});

test("Slots view: Overall is in Leagues, under the bench, and a bench player's week opens under his own row", () => {
  const shut = html(<PointsPage view="slots" data={FINAL} />);
  expectInOrder(plain(shut), ["Average", "Perfect score", "TopHLE Zeus", "Bench", "1 · Mid", "KT Bdd", "2 · Jungle", "KT Cuzz", "Overall"]);
  const bench = html(<PointsPage view="slots" data={FINAL} open="Bdd" />).split('class="slot-bench"')[1]!;
  expect(bench).toMatch(/starter-slot--bench[^"]*starter-slot--open"[^>]*aria-expanded="true"/);
  expectInOrder(plain(`<i>${bench}`), ["KT Bdd", "Full card", "KT Cuzz"]);
});

test("Rift view's bench is Slots view's rows: the tapped one framed, his week under the Rift and not under his row", () => {
  const out = html(<PointsPage data={FINAL} open="Bdd" />);
  const bench = out.split('class="points__bench-cells"')[1]!.split("points__series-panel")[0]!;
  expect(out).not.toContain("rift-bench-row");
  expect(bench.match(/starter-slot--bench/g)).toHaveLength(2);
  expect(bench).toMatch(/starter-slot--bench starter-slot--tapped[^"]*"[^>]*aria-pressed="true"/);
  expect(bench).not.toMatch(/aria-expanded|Full card/);
});
