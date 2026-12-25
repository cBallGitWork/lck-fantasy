// @vitest-environment node
// The tab icon and the phone's: every page asks for one, so a missing file is a 404 on each.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const ROOT = join(__dirname, "..", "..");
const ICON = "favicon.svg";
const PHONE_ICON = "apple-touch-icon.png";

test("index.html links the tab icon, and the icon is in public/ for every page", () => {
  expect(readFileSync(join(ROOT, "index.html"), "utf8")).toContain(`<link rel="icon" type="image/svg+xml" href="/${ICON}" />`);
  expect(existsSync(join(ROOT, "public", ICON))).toBe(true);
});

test("index.html links the phone's icon, and it is a 180 square PNG in public/", () => {
  expect(readFileSync(join(ROOT, "index.html"), "utf8")).toContain(`<link rel="apple-touch-icon" href="/${PHONE_ICON}" />`);
  const png = readFileSync(join(ROOT, "public", PHONE_ICON));
  expect(png.toString("latin1", 1, 4)).toBe("PNG");
  // A PNG's width and height are the two whole numbers after its first chunk's name.
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
});

test("the icon is Flol's F in the plate's ink on its ground, the LCK's, and valid XML (no -- in a comment)", () => {
  const svg = readFileSync(join(ROOT, "public", ICON), "utf8");
  const plate = readFileSync(join(ROOT, "docs", "design", "plate.md"), "utf8");
  // The Colour table's row for a job: its name, then the LCK's value.
  const token = (name: string) => plate.match(new RegExp(`\`--${name}\` \\| (#[0-9A-F]{6})`))?.[1];
  expect(token("ground")).toBeDefined();
  expect(svg).toContain(`fill="${token("ground")}"`);
  expect(svg).toContain(`fill="${token("ink")}"`);
  for (const comment of svg.match(/<!--([\s\S]*?)-->/g) ?? []) expect(comment.slice(4, -3)).not.toContain("--");
});
