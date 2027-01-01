// @vitest-environment node
// Home's live view: the Captain's C says what he scores times this week (spec/04-captain.md:26-27, both score ×2).
import { expect, test } from "vitest";
import { hovers, html } from "../../testing/render";
import { HOME_LIVE } from "./fixtures";
import { StreamPanel } from "./StreamPanel";

const captainLine = (data: typeof HOME_LIVE) => hovers(html(<StreamPanel data={data} />)).find(([word]) => word === "C")?.[1];

test("a Captain in the live series reads ×1.5, and ×2 while Double Captain is on", () => {
  expect(HOME_LIVE.inSeries.some((p) => p.mark === "C")).toBe(true);
  expect(captainLine(HOME_LIVE)).toBe("Scores ×1.5 this week, rounded down");
  expect(captainLine({ ...HOME_LIVE, liveBuff: { effect: "doubleCaptain", name: "Double Captain", does: "" } })).toBe("Scores ×2 this week");
});
