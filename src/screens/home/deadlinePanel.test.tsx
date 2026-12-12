// @vitest-environment node
// The deadline panel names a deadline rolled into the next split with its split (spec/12, Home;
// Craig, 9 Dec 2026).
import { expect, test } from "vitest";
import { expectInOrder, text } from "../../testing/render";
import { HOME_IDLE } from "./fixtures";
import { DeadlinePanel } from "./side";

const keys = { onPickTeam: () => {}, onTransfers: () => {} };

test("near Split 1's end, Week 9 then Split 2 Week 1, named with its split", () => {
  const next = [
    { week: 9, local: "Wed 10 Mar 7:45am" },
    { week: 1, split: "Split 2", local: "Wed 14 Apr 7:45am" },
  ];
  const out = text(<DeadlinePanel deadline={{ ...HOME_IDLE.deadline, next }} {...keys} />);
  expectInOrder(out, ["Next", "Week 9", "Wed 10 Mar 7:45am", "Split 2 Week 1", "Wed 14 Apr 7:45am"]);
  expect(out).not.toContain("Split 1");
});
