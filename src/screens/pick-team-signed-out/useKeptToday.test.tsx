// @vitest-environment node
// spec/09-onboarding.md (Picking as a guest): "A kept squad that is impossible, such as 12 starters or
// a made-up player, is dropped and the pick starts fresh" (Craig, 8 Dec 2026). The drop is said and the
// kept squad forgotten after the render, never in it, so a second render can't say it twice (#710's review).
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Squad } from "../../../convex/squads/squad";
import { html, noop } from "../../testing/render";
import { PART_SQUAD, PLAYERS, RULES } from "./fixtures";
import { useKeptToday } from "./index";
import { EMPTY_SQUAD } from "./pick";

const twelve: Squad = { ...PART_SQUAD, starters: Array.from({ length: 3 }, () => PART_SQUAD.starters).flat() };

function Kept({ squad, rules }: { squad: Squad; rules: typeof RULES.squad | undefined }) {
  return <output>{JSON.stringify(useKeptToday(squad, PLAYERS, rules))}</output>;
}

const shown = (squad: Squad) => html(<output>{JSON.stringify(squad)}</output>);

afterEach(() => vi.restoreAllMocks());

describe("the kept squad, judged as the front door renders", () => {
  test("an impossible one starts empty, with nothing said or forgotten during the render", () => {
    const error = vi.spyOn(console, "error").mockImplementation(noop);
    expect(html(<Kept squad={twelve} rules={RULES.squad} />)).toBe(shown(EMPTY_SQUAD));
    expect(error).not.toHaveBeenCalled();
  });

  test("one that fits comes back as kept", () => {
    expect(html(<Kept squad={PART_SQUAD} rules={RULES.squad} />)).toBe(shown(PART_SQUAD));
  });

  test("before the season's rules load, it is left as kept, judged by nothing", () => {
    expect(html(<Kept squad={twelve} rules={undefined} />)).toBe(shown(twelve));
  });
});
