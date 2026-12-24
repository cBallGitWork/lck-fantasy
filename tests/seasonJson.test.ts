import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { seasonJson } from "../scripts/seasonJson.mjs";

test("a part that fits on a line is on one; a longer one opens out, two spaces an indent", () => {
  const long = Array.from({ length: 20 }, (_, i) => ({ team: `T${i}`, won: 5_000_000 + i }));
  expect(seasonJson({ note: "x", splits: [{ number: 1, name: "Split 1" }], weights: [0.75, 0.25], picks: long })).toBe(
    `{\n  "note": "x",\n  "splits": [{ "number": 1, "name": "Split 1" }],\n  "weights": [0.75, 0.25],\n  "picks": [\n${long
      .map((p) => `    { "team": "${p.team}", "won": ${p.won} }`)
      .join(",\n")}\n  ]\n}\n`,
  );
});

test("the made-up prices it wrote read back as they were written", () => {
  const text = readFileSync("src/fixtures/prices.json", "utf8");
  expect(seasonJson(JSON.parse(text))).toBe(text);
});
