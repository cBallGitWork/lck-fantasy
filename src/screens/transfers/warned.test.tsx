// @vitest-environment node
// A step refused says why where it was pressed (approved/transfers/, What binds 8), until the next thing happens.
import { expect, test, vi } from "vitest";
import { MS_PER_MINUTE } from "../../../shared/time";
import type { DeadlineAt } from "../../parts";
import { html } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { Confirmed } from "./Confirmed";
import { TRANSFERS_PICTURE } from "./fixtures";
import { Foot } from "./Foot";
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

/** The warnings said out loud after the steps. */
function saidAfter(...steps: Step[]): string[] {
  clock.now = beforeDeadline;
  held.squad = TRANSFERS_PICTURE.squad;
  return [...html(<Stepped draw={draw} steps={steps} />).matchAll(/role="alert">.*?<span>(.*?)<\/span>/gs)].map((said) => said[1]!);
}

/** With nobody sold, a buy is refused. */
const REFUSED = ["Sell a player first"];

test.each<[string, Step]>([
  ["a sale", sellSiwoo],
  ["Reset", (page) => given(given(page, Foot).reset, "button").onClick!({} as never)],
  ["Undo", (page) => given(page, Confirmed).onUndo("c2")],
  ["closing the list", (page) => given(page, PlayerList).onClose()],
  ["the deadline passing", passDeadline],
  ["a confirm made on another page", confirmElsewhere],
])("%s clears why a buy was refused", (_name, step) => {
  expect(saidAfter(buyKingen)).toEqual(REFUSED);
  expect(saidAfter(buyKingen, step)).not.toContain(REFUSED[0]);
});

test("after the deadline, a refused buy still says why", () => {
  expect(saidAfter(passDeadline, buyKingen)).toEqual(REFUSED);
});
