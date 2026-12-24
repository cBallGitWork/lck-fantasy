import { expect, test } from "vitest";
import { addTo } from "./addTo";

test("an item joins its key's list in the order added, and a new key starts one", () => {
  const roles = new Map<string, string[]>([["T1", ["top"]]]);
  addTo(roles, "T1", "mid");
  addTo(roles, "GEN", "bot");
  expect([...roles]).toEqual([["T1", ["top", "mid"]], ["GEN", ["bot"]]]);
});
