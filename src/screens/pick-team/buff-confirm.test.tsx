// @vitest-environment node
// A buff asks before it plays (Craig, 30 Nov 2026, "Yes to all"; issue #589): Play opens a sheet with
// the buff's name, its one line, then Cancel or Play. Nothing changes until its Play.
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { expect, test } from "vitest";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { Buffs } from "./Buffs";
import { PICK_TEAM_DATA, SAVED_TEAM } from "./fixtures";
import { changeCount, type PickAction, type PickState } from "./model";
import { PickTeamView } from "./PickTeam";
import { NONE_TAPPED, reduce, view } from "./pick-team.setup";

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
const asked = press(NONE_TAPPED, card("Double Captain"), "onPlay");

test("Play opens the sheet: the buff's name, its one line, then Cancel and Play; nothing on the team changes", () => {
  expect(asked.draft).toBe(SAVED_TEAM);
  expect(changeCount(asked.saved, asked.draft, asked.landed)).toBe(0);
  expect(html(view(NONE_TAPPED))).not.toContain(SHEET);
  expect(html(view(asked))).toContain(SHEET);
  expectInOrder(text(view(asked)), ["Play Double Captain?", PICK_TEAM_DATA.buffs[0]!.does, "Cancel", "Play"]);
  // The buff still says Available behind it.
  expect(text(view(asked))).toContain("Double CaptainAvailablePlay");
});

test("Play then Cancel leaves every buff unplayed, and the sheet shut", () => {
  const kept = press(asked, sheet, "onKeep");
  expect(kept.draft).toBe(SAVED_TEAM);
  expect(kept.asking).toBeUndefined();
  expect(html(view(kept))).not.toContain(SHEET);
  expect(text(view(kept))).toContain("Double CaptainAvailablePlay");
});

test("Play then the sheet's Play plays it, and greys any other buff", () => {
  const played = press(asked, sheet, "onPlay");
  expect(played.draft.buff).toBe("doubleCaptain");
  expect(played.asking).toBeUndefined();
  // Double Captain is Pick Team's only buff now, so the kept Bench Boost stands in for another.
  const two = { ...PICK_TEAM_DATA, buffs: [{ name: "Bench Boost", does: "", here: "benchBoost" as const }, ...PICK_TEAM_DATA.buffs] };
  const out = text(<PickTeamView data={two} state={played} dispatch={noop} />);
  expect(out).not.toContain("Play Double Captain?");
  expectInOrder(out, ["Bench Boost", "Unavailable", "Double Captain", "Not saved", "Cancel"]);
});

test("F86: Double Captain played says Not saved until Save team, then On this week; cancelled and played again it is as saved", () => {
  const played = press(asked, sheet, "onPlay");
  expect(text(view(played))).toContain("Double CaptainNot savedCancel");
  expect(text(view(played))).not.toContain("On this week");
  const saved = reduce(played, { type: "save" });
  expect(text(view(saved))).toContain("Double CaptainOn this weekCancel");
  const again = [{ type: "cancelBuff" }, { type: "playBuff", buff: "doubleCaptain" }] satisfies PickAction[];
  expect(text(view(again.reduce(reduce, saved)))).toContain("Double CaptainOn this weekCancel");
});

test("a buff already on this week asks nothing more", () => {
  const on = reduce(NONE_TAPPED, { type: "playBuff", buff: "doubleCaptain" });
  expect(reduce(on, { type: "askBuff", buff: "doubleCaptain" })).toBe(on);
});

test("Double Captain's sheet names who gets the second C before it is played, the one it then lands on (spec/04)", () => {
  const landed = press(asked, sheet, "onPlay").draft.secondCaptain;
  expect(landed).toBe("ruler");
  expectInOrder(text(view(asked)), ["Play Double Captain?", "2nd Captain", "GEN Ruler", "Move it from another starter's card.", "Counts once you save your team.", "Cancel", "Play"]);
});
