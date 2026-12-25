// @vitest-environment node
// What the last step did, at the list's top (Craig, 26 Nov 2026): it goes with the changes it was about.
import { expect, test, vi } from "vitest";
import { MS_PER_MINUTE } from "../../../shared/time";
import type { DeadlineAt } from "../../parts";
import { MainAction, SaveBar } from "../../parts";
import { html } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { ConfirmSheet } from "./ConfirmSheet";
import { Confirmed } from "./Confirmed";
import { TRANSFERS_PICTURE } from "./fixtures";
import { EMPTY_PLAN } from "./plan";
import { PlayerList } from "./PlayerList";
import { Starters } from "./Squad";
import { TransfersPage } from "./TransfersPage";

/** The deadline read off the clock at each render: a server render runs no timers. */
vi.mock("../../parts", async (actual) => {
  const { deadlineAt } = await vi.importActual<typeof import("../../parts/util/deadline")>("../../parts/util/deadline");
  return {
    ...(await actual<typeof import("../../parts")>()),
    useDeadline: (deadline: DeadlineAt, next: DeadlineAt, now: () => number) => deadlineAt(deadline, next, now()),
  };
});

const beforeDeadline = Date.parse(TRANSFERS_PICTURE.deadline.at) - MS_PER_MINUTE;
const clock = { now: beforeDeadline };

/** The nine as the server has them. */
const held = { squad: TRANSFERS_PICTURE.squad };

const draw = () => TransfersPage({ ...TRANSFERS_PICTURE, squad: held.squad, initialPlan: EMPTY_PLAN, now: () => clock.now });

const kingen = TRANSFERS_PICTURE.players.find((p) => p.name === "Kingen")!;
const sellSiwoo: Step = (page) => given(page, Starters).onSell("flex");
const buyKingen: Step = (page) => given(page, PlayerList).onBuy(kingen);
const passDeadline: Step = () => {
  clock.now = beforeDeadline + 2 * MS_PER_MINUTE;
};

/** Siwoo sold for Kingen on another page. */
const confirmElsewhere: Step = () => {
  held.squad = held.squad.map((p) => (p.name === "Siwoo" ? { ...kingen, slot: p.slot } : p));
};

/** The note's words after the steps. */
function noteAfter(...steps: Step[]): string | undefined {
  clock.now = beforeDeadline;
  held.squad = TRANSFERS_PICTURE.squad;
  return html(<Stepped draw={draw} steps={steps} />).match(/class="transfers__note" role="status">(.*?)<\/p>/)?.[1];
}

test("a buy is said until something else happens", () => {
  expect(noteAfter(sellSiwoo)).toBe("Siwoo removed");
  expect(noteAfter(sellSiwoo, buyKingen)).toBe("Kingen added");
});

test.each<[string, Step[]]>([
  ["Reset", [(page) => given(given(page, SaveBar).apart, "button").onClick!({} as never)]],
  ["Undo", [(page) => given(page, Confirmed).onUndo("c2")]],
  ["Confirm", [(page) => given(page, MainAction).onClick!(), (page) => given(page, ConfirmSheet).onConfirm()]],
  ["the deadline passing", [passDeadline]],
  ["a confirm made on another page", [confirmElsewhere]],
])("%s clears it with the changes", (_name, steps) => {
  expect(noteAfter(sellSiwoo, buyKingen, ...steps)).toBe("");
});

test("after the deadline, a refused buy still says why", () => {
  expect(noteAfter(passDeadline, buyKingen)).toContain("Sell a player first");
});
