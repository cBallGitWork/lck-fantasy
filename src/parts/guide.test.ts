// @vitest-environment node
// The UI guide (docs/design/ui-guide.md) is what new screens are built from, so it may only name what exists.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";

const GUIDE = "docs/design/ui-guide.md";
const guide = readFileSync(GUIDE, "utf8");
const source = ["src/parts", "src/rift"]
  .flatMap((folder) => readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((path) => path.endsWith(".tsx") && !path.includes(".test.")).map((path) => readFileSync(`${folder}/${path}`, "utf8")))
  .join("\n");

test("every part the UI guide names is a part of the site", () => {
  const named = [...new Set([...guide.matchAll(/`([A-Z][A-Za-z]+)(?: [a-z]+)?`/g)].map((match) => match[1]!))];
  expect(named.length).toBeGreaterThan(40);
  expect(named.filter((name) => !new RegExp(`export (?:function|const) ${name}\\b`).test(source))).toEqual([]);
});

test("every picture the UI guide shows is there, and none is left over", () => {
  const shown = [...guide.matchAll(/\]\(ui-guide\/([\w-]+\.png)\)/g)].map((match) => match[1]!);
  expect(shown.filter((name) => !existsSync(`docs/design/ui-guide/${name}`))).toEqual([]);
  expect(readdirSync("docs/design/ui-guide").filter((name) => name.endsWith(".png") && !shown.includes(name))).toEqual([]);
});
