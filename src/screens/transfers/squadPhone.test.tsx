// @vitest-environment node
// The squad on a phone keeps the rows every page's lineup has there (approved/transfers/, What binds 23).
import { expect, test, vi } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { mToWon } from "../../parts";
import { PICTURE_PLAN, SOLD_PLAN, TRANSFERS_PICTURE } from "./fixtures";
import { TransfersPage } from "./TransfersPage";

vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true, useSnug: () => true, useWrapped: () => true }));

const draw = (initialPlan: typeof SOLD_PLAN) => <TransfersPage {...TRANSFERS_PICTURE} initialPlan={initialPlan} />;

test("nine slots, not the desk's list: each his role, team and name, season points, the week by day, price and ×; one bought says who he is for", () => {
  const page = html(draw(PICTURE_PLAN));
  expect(page.match(/class="starter-slot /g)).toHaveLength(9);
  expect(page).not.toContain('class="transfers__squad"');
  expect(page).toContain('aria-label="Sell Zeus"');
  expectInOrder(text(draw(PICTURE_PLAN)), ["TopHLE ZeusSeason 4420/01 v DK23/01 v NS₩14.0m", "Flex · TopBuyingNS Kingenfor SiwooSeason 24", "Bench", "1 · MidKT BddSeason 22"]);
});

test("a sold player's slot is empty and dashed, with who is going and his way back", () => {
  const page = html(draw(SOLD_PLAN));
  expect(page.match(/empty-slot--sold/g)).toHaveLength(1);
  expect(page).toContain('aria-label="Buy a player"');
  expectInOrder(text(draw(SOLD_PLAN)), ["Selling", "DK Siwoo", "Put back"]);
});

test("one or two swaps stand open over the key without a tap; a third shuts them to their count (What binds 6)", () => {
  const lucid = TRANSFERS_PICTURE.players.find((p) => p.name === "Lucid")!;
  const plan = (more: object) => ({ sold: { ...PICTURE_PLAN.sold, ...more }, replacing: null });
  const shut = (page: string) => /<div id="[^"]+" hidden="" class="transfers__tray"/.test(page);
  expect(shut(html(draw(plan({}))))).toBe(false);
  expect(shut(html(draw(plan({ jng: lucid }))))).toBe(false);
  expect(shut(html(draw(plan({ jng: lucid, mid: null }))))).toBe(true);
});

test("over the budget half way through a deal keeps the key for the next buy; with nobody left to buy, why it is over stands in its place", () => {
  const over = (sold: object) => text(<TransfersPage {...TRANSFERS_PICTURE} rules={{ ...TRANSFERS_PICTURE.rules, bank: mToWon(-40) }} initialPlan={{ sold: { ...PICTURE_PLAN.sold, ...sold }, replacing: null }} />);
  expect(over({ mid: null })).toContain("Choose a player ›");
  expect(over({})).not.toContain("Review 1 transfer ›");
  expectInOrder(over({}), ["Not confirmed · 1", "Over budget by"]);
});
