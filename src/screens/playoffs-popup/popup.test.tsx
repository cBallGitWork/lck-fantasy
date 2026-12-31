// @vitest-environment node
// What the playoffs pop-up shows (docs/design/approved/playoffs-popup/); when it opens is opens.test.tsx's.
import { describe, expect, test } from "vitest";
import type { RaisedStageFacts } from "../../../convex/gameweeks/homeFacts";
import { MS_PER_WEEK } from "../../../shared/time";
import { expectInOrder, html, noop, plain } from "../../testing/render";
import { RULES } from "../help/rules/words";
import { RAISED_RULE } from ".";
import { POPUP_STATES } from "./fixtures";
import { Popup } from "./Popup";
import { popupOf, shirtOf } from "./server";
import type { PopupData } from "./types";

const PICTURE = POPUP_STATES.playoffs!;
const drawn = (data: Partial<PopupData> = {}) => html(<Popup data={{ ...PICTURE, ...data }} onClose={noop} onTransfers={noop} onRules={noop} />);
const shirts = (out: string) => out.match(/shirt-tile--three"/g)?.length ?? 0;

describe("what it says", () => {
  test("the picture's words and figures, in its order", () => {
    expectInOrder(plain(drawn()), ["LCK · 6 teams left", "Playoffs", "GEN", "T1", "HLE", "DK", "KT", "BFX", "Budget", "₩110m", "Was ₩100m", "+₩10m to spend", "Max from one team", "3", "Was 2", "Coach included", "Free transfers1", "RemakeReady", "DeadlineSat 8:45am", "Transfers", "Rules"]);
    expect(shirts(drawn())).toBe(3);
  });

  test("a stage whose teams aren't known yet leaves out the tiles and the count", () => {
    const out = drawn({ teams: null });
    expect(out).not.toContain("playoffs-popup__team");
    expect(plain(out)).not.toContain("left");
    expect(plain(out)).toContain("LCK");
  });

  test("Remake played says so, a season without it has no line, and no free transfers left is 0", () => {
    expect(plain(drawn({ remake: { name: "Remake", played: true }, freeTransfers: 0 }))).toContain("Free transfers0RemakePlayed");
    expect(plain(drawn({ remake: null }))).not.toContain("Remake");
    expect(plain(drawn({ freeTransfers: null }))).toContain("Free transfersUnlimited");
  });

  test("a limit that didn't rise has no Was; one taken off says so, with no shirts to count it", () => {
    expect(plain(drawn({ budget: { now: 100_000_000, was: 100_000_000 } }))).not.toMatch(/Was ₩|to spend/);
    const free = drawn({ teamCap: { now: null, was: 2 } });
    expect(plain(free)).toContain("No limitWas 2");
    expect(shirts(free)).toBe(0);
  });

  test("a budget that isn't whole keeps its decimal", () => {
    expect(plain(drawn({ budget: { now: 112_500_000, was: 100_000_000 } }))).toContain("₩112.5mWas ₩100m+₩12.5m to spend");
  });
});

describe("from the server's facts", () => {
  const AT = Date.UTC(2026, 7, 1);
  const FACTS: RaisedStageFacts = { simNow: AT, split: 2, stage: "Playoffs", teams: ["GEN", "HLE"], favourite: "HLE", budget: PICTURE.budget, teamCap: PICTURE.teamCap, freeTransfers: 2, remake: null, deadline: AT + MS_PER_WEEK - 1 };

  test("the shirts are the team the manager supports, or the top seed's where that team is out or none", () => {
    expect(shirtOf(["GEN", "HLE"], "HLE")).toBe("HLE");
    expect(shirtOf(["GEN", "HLE"], "T1")).toBe("GEN");
    expect(shirtOf(["GEN", "HLE"], null)).toBe("GEN");
    expect(shirtOf(null, "T1")).toBe("T1");
    expect(shirtOf(null, null)).toBeNull();
  });

  test("the deadline is in the manager's own zone, with its date once a week or more off", () => {
    expect(popupOf(FACTS, "UTC", AT).deadline).toBe("Fri 11:59pm");
    expect(popupOf(FACTS, "Asia/Seoul", AT).deadline).toBe("Sat 8:59am");
    expect(popupOf({ ...FACTS, deadline: AT + MS_PER_WEEK }, "UTC", AT).deadline).toBe("8 Aug 12:00am");
  });
});

test("its Rules key opens Help on a rule that is there", () => {
  expect(RULES.flatMap(({ items }) => items.map(({ id }) => id))).toContain(RAISED_RULE);
});
