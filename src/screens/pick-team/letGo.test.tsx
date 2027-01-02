// @vitest-environment node
// Either Captain key lets go of the player, so his card and the key go: focus is on his slot first (F21).
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import type { PickAction } from "./model";
import { NONE_TAPPED, playerOf, run } from "./pick-team.setup";
import { PlayerFoot } from "./PlayerCard";

type Part = ReactElement<{ children?: ReactNode; onClick?: () => void }>;

/** The key reading `word` in what the phone's row draws. */
function keyReading(node: ReactNode, word: string): Part | undefined {
  if (Array.isArray(node)) return (node as ReactNode[]).map((child) => keyReading(child, word)).find(Boolean);
  if (!isValidElement(node)) return undefined;
  const part = node as Part;
  if (part.props.onClick && part.props.children === word) return part;
  const inside = part.props.children ?? (typeof part.type === "function" && part.type.name === "CardKeys" ? (part.type as (props: unknown) => ReactNode)(part.props) : undefined);
  return keyReading(inside, word);
}

afterEach(() => vi.unstubAllGlobals());

test.each(["Make Captain", "Make 2nd Captain"])("F21: %s puts focus on his slot before he is let go of", (word) => {
  const did: string[] = [];
  vi.stubGlobal("document", { querySelector: (at: string) => ({ focus: () => did.push(at) }) });
  const state = run({ ...NONE_TAPPED, selected: "zeus" }, { type: "playBuff", buff: "doubleCaptain" });
  const key = keyReading(PlayerFoot({ state, player: playerOf("zeus"), dispatch: ({ type }: PickAction) => did.push(type) }), word);
  key?.props.onClick?.();
  expect(did).toEqual(['.pick-team__stage [aria-pressed="true"]', word === "Make Captain" ? "makeCaptain" : "makeSecondCaptain"]);
});
