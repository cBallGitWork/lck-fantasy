// @vitest-environment node
// A buff asks before it plays (Craig, 30 Nov 2026, "Yes to all"; issue #589): Play opens a sheet with
// the buff's name, its one line, then Cancel or Play. Nothing changes until its Play.
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { expect, test } from "vitest";
import { expectInOrder, html, text } from "../../testing/render";
import { Buffs } from "./Buffs";
import { PICK_TEAM_DATA, PICK_TEAM_STATES, SAVED_TEAM, type PickPlayer } from "./fixtures";
import { changeCount, pickReducer, type PickAction, type PickState } from "./rules";
import { PickTeamView } from "./PickTeamView";

const playerOf = (id: string) => PICK_TEAM_DATA.players[id] as PickPlayer;
const reduce = pickReducer(
  (id) => playerOf(id).role,
  (id) => playerOf(id).priceM,
);
const view = (state: PickState) => <PickTeamView data={PICK_TEAM_DATA} state={state} dispatch={() => {}} />;
const START: PickState = { ...PICK_TEAM_STATES.rift, selected: undefined };
const SHEET = 'role="dialog"';

type Keyed = ReactElement<Record<string, unknown> & { children?: ReactNode }>;

/** The first element in the Buffs panel whose props match, as React would hand them to the part. */
function find(node: ReactNode, match: (props: Record<string, unknown>) => boolean): Keyed | undefined {
  if (Array.isArray(node)) return (node as ReactNode[]).map((child) => find(child, match)).find(Boolean);
  if (!isValidElement(node)) return undefined;
  const element = node as Keyed;
  return match(element.props) ? element : find(element.props.children, match);
}

/** Presses `key` on the element `match` finds in the Buffs panel at `state`, and returns the state after what it sends. */
function press(state: PickState, match: (props: Record<string, unknown>) => boolean, key: string): PickState {
  const sent: PickAction[] = [];
  const panel = Buffs({ data: PICK_TEAM_DATA, state, dispatch: (action) => sent.push(action) });
  const element = find(panel, match);
  expect(element, `an element with ${key}`).toBeDefined();
  (element?.props[key] as () => void)();
  return sent.reduce(reduce, state);
}

const card = (name: string) => (props: Record<string, unknown>) => props.name === name;
const sheet = (props: Record<string, unknown>) => props.buff !== undefined;
const asked = press(START, card("Double Captain"), "onPlay");

test("Play opens the sheet: the buff's name, its one line, then Cancel and Play; nothing on the team changes", () => {
  expect(asked.draft).toBe(SAVED_TEAM);
  expect(changeCount(asked.saved, asked.draft, asked.landed)).toBe(0);
  expect(html(view(START))).not.toContain(SHEET);
  expect(html(view(asked))).toContain(SHEET);
  expectInOrder(text(view(asked)), ["Play Double Captain?", PICK_TEAM_DATA.buffs[1]!.does, "Cancel", "Play"]);
  // Every buff still says Available behind it.
  expect(text(view(asked)).match(/Available/g)).toHaveLength(3);
});

test("Play then Cancel leaves every buff unplayed, and the sheet shut", () => {
  const kept = press(asked, sheet, "onKeep");
  expect(kept.draft).toBe(SAVED_TEAM);
  expect(kept.asking).toBeUndefined();
  expect(html(view(kept))).not.toContain(SHEET);
  expect(text(view(kept)).match(/Available/g)).toHaveLength(3);
});

test("Play then the sheet's Play plays it and greys the others", () => {
  const played = press(asked, sheet, "onPlay");
  expect(played.draft.buff).toBe("doubleCaptain");
  expect(played.asking).toBeUndefined();
  const out = text(view(played));
  expect(out).not.toContain("Play Double Captain?");
  expectInOrder(out, ["Bench Boost", "Unavailable", "Double Captain", "On this week", "Coach Diff", "Unavailable"]);
});

test("a buff already on this week asks nothing more", () => {
  const on = reduce(START, { type: "playBuff", buff: "benchBoost" });
  expect(reduce(on, { type: "askBuff", buff: "doubleCaptain" })).toBe(on);
});
