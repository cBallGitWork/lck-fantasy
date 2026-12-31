// @vitest-environment node
import { expect, test, vi } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { PICK_TEAM_STATES } from "./fixtures";
import { view } from "./pick-team.setup";

// Rift view on a phone (approved/pick-team/, What binds 24): the page as a narrow window draws it.
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true }));

test("a phone's tile names no role but the Flex's and the Coach's, as icons; the Flex's says the role he plays, and his news keeps its day", () => {
  const markup = html(view(PICK_TEAM_STATES.pick));
  expect(markup.match(/class="week-rift__named"/g)).toHaveLength(2);
  expect(markup).not.toContain('class="week-rift__role"');
  const out = text(view(PICK_TEAM_STATES.pick));
  expect(out).toContain("Flex · Top");
  expect(out).toMatch(/Not starting Wed 20 Jan/);
  expect(out).toContain("T1 Fakerv KT, GEN");
});

test("List view on a phone: the nine are the lineup's own slots, his news once as a tag, the week, price and points under his name, and the C on the Captain's tile", () => {
  const markup = html(view(PICK_TEAM_STATES.slots));
  expect(markup.match(/class="starter-slot starter-slot--short/g)).toHaveLength(9);
  expect(markup.match(/starter-slot--bench/g)).toHaveLength(2);
  expect(markup).not.toContain('class="squad-table');
  expect(markup.match(/class="captain-mark captain-mark--short" role="img" aria-label="Captain">C/g)).toHaveLength(1);
  // Faker tapped: he alone is framed, Bdd carries the swap mark, the other seven are lowered.
  expect(["tapped", "swap", "lowered"].map((state) => markup.match(new RegExp(`starter-slot--${state}`, "g"))?.length)).toEqual([1, 1, 7]);
  expect(markup).toMatch(/starter-slot--bench starter-slot--swap(?:(?!class="starter-slot ).)*Bdd(?:(?!class="starter-slot ).)*aria-label="Can swap"/);
  expectInOrder(text(view(PICK_TEAM_STATES.slots)), ["Top", "HLE Zeus", "20/01 v DK", "23/01 v NS", "₩14.0m", "Mid", "T1 Faker", "Flex · Top", "Not starting 20/01", "DK Siwoo", "Bench", "1 · Mid", "KT Bdd", "2 · Jungle", "KT Cuzz"]);
});
