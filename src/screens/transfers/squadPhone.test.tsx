// @vitest-environment node
// The squad on a phone keeps the rows every page's lineup has there (approved/transfers/, What binds 23).
import { expect, test, vi } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { PICTURE_PLAN, SOLD_PLAN, TRANSFERS_PICTURE } from "./fixtures";
import { TransfersPage } from "./TransfersPage";

vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true, useWrapped: () => true }));

const draw = (initialPlan: typeof SOLD_PLAN) => <TransfersPage {...TRANSFERS_PICTURE} initialPlan={initialPlan} />;

test("nine slots, not the desk's list: each his role, team and name, season points, the week by day, price and ×; one bought says who he is for", () => {
  const page = html(draw(PICTURE_PLAN));
  expect(page.match(/class="starter-slot /g)).toHaveLength(9);
  expect(page).not.toContain('class="transfers__squad"');
  expect(page).toContain('aria-label="Sell Zeus"');
  expectInOrder(text(draw(PICTURE_PLAN)), ["TopHLE Zeus44 ptsWed v DKSat v NS₩14.0m", "Flex · TopBuyingNS Kingenfor Siwoo24 pts", "Bench", "1 · MidKT Bdd22 pts"]);
});

test("a sold player's slot is empty and dashed, with who is going and his way back", () => {
  const page = html(draw(SOLD_PLAN));
  expect(page.match(/empty-slot--sold/g)).toHaveLength(1);
  expect(page).toContain('aria-label="Buy a Top"');
  expectInOrder(text(draw(SOLD_PLAN)), ["Selling", "DK Siwoo", "Put back"]);
});
