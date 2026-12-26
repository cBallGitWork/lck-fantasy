// @vitest-environment node
import { expect, test, vi } from "vitest";
import { expectInOrder, html, plain } from "../../testing/render";
import { POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { SeriesFold } from "./PointsSeries";

// Points on a phone (approved/points/, What binds 12 to 15, 21 and 22).
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true }));

const FINAL = POINTS_WEEKS.get(2)!;

test("Rift view: Rift | Slots, the Rift, his week with each series shut, Full card, Bench, then Overall and its gaps, then the rest", () => {
  const out = html(<PointsPage data={FINAL} />);
  expectInOrder(plain(out), ["Points", "RiftSlots", "Split 1 Week 2", "Average", "112", "Highest", "HLE Zeus15", "T1 Faker Mid20 × 1.530", "CCaptainCaptains averaged", "Wedv DNS", "Friv BFX", "Full card", "Bench", "Overall", "pts to", "Your week"]);
  expect(out.match(/class="tier-crest /g)).toHaveLength(1);
  expect(out.match(/points__series-head--opens key-bare" aria-expanded="false"/g)).toHaveLength(2);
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

test("Slots view: Overall stays in the head, and a bench player's week opens under his own row", () => {
  const shut = html(<PointsPage view="slots" data={FINAL} />);
  expectInOrder(plain(shut), ["Overall", "Average", "Perfect score", "TopHLE Zeus", "Bench", "1 Mid KT Bdd", "2 Jungle KT Cuzz"]);
  const bench = html(<PointsPage view="slots" data={FINAL} open="Bdd" />).split('class="points__phone-bench"')[1]!;
  expect(bench).toMatch(/points__bench-cell--open" aria-expanded="true"/);
  expectInOrder(plain(`<i>${bench}`), ["KT Bdd", "Full card", "KT Cuzz"]);
});
