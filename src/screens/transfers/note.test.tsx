// @vitest-environment node
// What the last step did, at the list's top (Craig, 26 Nov 2026): it goes with the changes it was about.
import { isValidElement, useState, type ComponentProps, type FunctionComponent, type ReactElement, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { MS_PER_MINUTE } from "../../../shared/time";
import type { DeadlineAt } from "../../parts";
import { html } from "../../testing/render";
import { ConfirmSheet } from "./ConfirmSheet";
import { Confirmed } from "./Confirmed";
import { TRANSFERS_PICTURE } from "./fixtures";
import { EMPTY_PLAN } from "./plan";
import { PlayerList } from "./PlayerList";
import { RiftSquad } from "./RiftSquad";
import { TransfersPage } from "./TransfersPage";
import { YourTransfers } from "./YourTransfers";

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

/** The props the page gives a part, wherever in the page it stands. */
function given<P>(page: ReactNode, part: FunctionComponent<P>): P {
  const find = (node: ReactNode): ReactElement | undefined => {
    if (Array.isArray(node)) return (node as ReactNode[]).map(find).find(Boolean);
    if (!isValidElement<{ children?: ReactNode; side?: ReactNode }>(node)) return undefined;
    return node.type === part ? node : (find(node.props.side) ?? find(node.props.children));
  };
  const found = find(page);
  expect(found, `${part.name} on the page`).toBeDefined();
  return found!.props as P;
}

type Step = (page: ReactNode) => void;

/** The page with each step taken in turn: its hooks run inside this one component, whose render-phase updates re-run them with their state kept. */
function Stepped({ steps }: { steps: Step[] }) {
  const [taken, setTaken] = useState(0);
  const page = TransfersPage({ ...TRANSFERS_PICTURE, initialPlan: EMPTY_PLAN, now: () => clock.now });
  const step = steps[taken];
  if (step) {
    step(page);
    setTaken(taken + 1);
  }
  return page;
}

const kingen = TRANSFERS_PICTURE.players.find((p) => p.name === "Kingen")!;
const sellSiwoo: Step = (page) => given<ComponentProps<typeof RiftSquad>>(page, RiftSquad).onSell("flex");
const buyKingen: Step = (page) => given(page, PlayerList).onBuy(kingen);
const passDeadline: Step = () => {
  clock.now = beforeDeadline + 2 * MS_PER_MINUTE;
};

/** The note's words after the steps. */
function noteAfter(...steps: Step[]): string | undefined {
  clock.now = beforeDeadline;
  return html(<Stepped steps={steps} />).match(/class="transfers__note" role="status">(.*?)<\/p>/)?.[1];
}

test("a buy is said until something else happens", () => {
  expect(noteAfter(sellSiwoo)).toBe("Siwoo removed");
  expect(noteAfter(sellSiwoo, buyKingen)).toBe("Kingen added");
});

test.each<[string, Step[]]>([
  ["Reset", [(page) => given(page, YourTransfers).onReset()]],
  ["Undo", [(page) => given(page, Confirmed).onUndo("c2")]],
  ["Confirm", [(page) => given(page, YourTransfers).onReview(), (page) => given(page, ConfirmSheet).onConfirm()]],
  ["the deadline passing", [passDeadline]],
])("%s clears it with the changes", (_name, steps) => {
  expect(noteAfter(sellSiwoo, buyKingen, ...steps)).toBe("");
});

test("after the deadline, a refused buy still says why", () => {
  expect(noteAfter(passDeadline, buyKingen)).toContain("Sell a player first");
});
