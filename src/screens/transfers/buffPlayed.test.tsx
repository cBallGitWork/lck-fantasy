// @vitest-environment node
// A buff played just after a confirm: once it goes through, the just-confirmed block goes, as on any next step; a refused
// one leaves it (spec/06, Remake; approved/transfers/, What binds 12).
import type { ReactNode, SetStateAction } from "react";
import { expect, test, vi } from "vitest";
import { REMAKE } from "../../fixtures/week3";
import { html, plain } from "../../testing/render";
import { given } from "../../testing/steps";
import type { SaveOutcome } from "../../parts";
import { Buffs } from "./Buffs";
import { PICTURE_PLAN, TRANSFERS_PICTURE } from "./fixtures";
import { EMPTY_PLAN, moves } from "./plan";
import { TransfersPage } from "./TransfersPage";
import { WORDS } from "./words";

// A static render keeps no state, so each useState is kept here by its place, for the page to be drawn again once a send lands.
const kept = vi.hoisted(() => ({ values: [] as unknown[], at: 0 }));
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useState: <S,>(initial: S | (() => S)) => {
    const at = kept.at++;
    if (!(at in kept.values)) kept.values[at] = typeof initial === "function" ? (initial as () => S)() : initial;
    const set = (next: SetStateAction<S>) => void (kept.values[at] = typeof next === "function" ? (next as (was: S) => S)(kept.values[at] as S) : next);
    return [kept.values[at], set];
  },
}));

const kingenIn = { title: WORDS.confirmed, moves: moves(TRANSFERS_PICTURE.squad, PICTURE_PLAN), cost: "−6 pts · 1 extra transfer" };
/** The week once Remake is on: the server has dropped the confirm's −6. */
const remade = { buffs: [{ ...REMAKE, state: { kind: "on" as const } }], confirms: TRANSFERS_PICTURE.confirms.map((c) => ({ ...c, hit: 0 })) };

/** The page just after Siwoo → Kingen for −6, Remake's sheet open, its Play answered with `outcome`; its text before and after. */
async function playRemake(outcome: SaveOutcome, after: object) {
  kept.values = [];
  let props = { ...TRANSFERS_PICTURE, initialPlan: EMPTY_PLAN, justDone: kingenIn, asking: REMAKE.name, onPlayBuff: async () => outcome };
  let page: ReactNode;
  const Page = () => (page = TransfersPage(props));
  const draw = () => ((kept.at = 0), plain(html(<Page />)));
  const before = draw();
  given(page, Buffs).onPlay(REMAKE.name);
  await new Promise((landed) => setTimeout(landed));
  props = { ...props, ...after };
  return { before, after: draw() };
}

test("Remake gone through: the block with its −6 goes, and no −6 is left on the page", async () => {
  const { before, after } = await playRemake({ saved: true }, remade);
  expect(before).toContain("−6 pts · 1 extra transfer");
  expect(after).not.toContain(WORDS.confirmed);
  expect(after).not.toContain("−6");
});

test("Remake refused: the block stays", async () => {
  const { after } = await playRemake({ refused: "Not played. You can't play that buff this week." }, {});
  expect(after).toContain(WORDS.confirmed);
  expect(after).toContain("−6 pts · 1 extra transfer");
});
