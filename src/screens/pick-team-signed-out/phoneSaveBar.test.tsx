// A phone's save bar on Pick your squad (approved/front-door/, What binds 18).
import { expect, test, vi } from "vitest";
import { html } from "../../testing/render";
import { PART_SQUAD } from "./fixtures";
import { FrontDoorPage } from "./FrontDoorPage";
import { MADE_UP } from "./index";
import { EMPTY_SQUAD } from "./rules";

vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => true }));

const markup = (squad = EMPTY_SQUAD) => html(<FrontDoorPage {...MADE_UP} countries={[]} country="" initialSquad={squad} />);

test("on a phone Save team is in the bar pinned to the window's foot, after how many are left, and nowhere else", () => {
  expect(markup(PART_SQUAD)).toMatch(/<div class="save-bar"><div class="save-bar__row" role="group" aria-label="Save"><span class="save-bar__count">5 to pick<\/span><span class="save-bar__key">/);
  expect(markup().match(/main-action__key/g)).toHaveLength(1);
  expect(markup()).toMatch(/9 to pick.*disabled="">Save team/);
});
