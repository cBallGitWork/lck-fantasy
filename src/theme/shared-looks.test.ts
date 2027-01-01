// @vitest-environment node
// A look three pages share is one class in base.css, never written out again in a page's or a part's own CSS.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const SRC = join(import.meta.dirname, "..");

/** Each shared class, by the declarations that give away a copy of it. */
const LOOKS: Record<string, string[]> = {
  "display-face": ["font-family: var(--font-display)", "font-weight: var(--w-black)", "line-height: var(--lh-tight)", "letter-spacing: var(--track-head)"],
  "on-plate": ["--ink: var(--plate-ink)", "--on-ink: var(--plate)", "background: var(--plate)"],
  "on-frame": ["--ink: var(--frame-ink)", "--on-ink: var(--frame)", "background: var(--frame)"],
  "on-band": ["--ink: var(--band-ink)", "--on-ink: var(--band)", "background: var(--band)"],
  "quiet-box": ["background: var(--bar)", "border: solid var(--rule)", "border-width: var(--m-rule) 0"],
};

/** The ground `on-band` is named after: a band is a part, with its own height and side space (`Band.css`). */
const HOME = "parts/frame/Band.css";

/** The rules in `css` for one class alone that write out a shared look. Any other selector, or one in a media query, has no element to put the class on. */
function copies(css: string): string[] {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/^(\.[\w-]+) \{\n([^}]*)\}/gm);
  return [...rules].flatMap(([, selector, body]) => {
    const has = new Set(body!.split(";").map((line) => line.trim()));
    return Object.keys(LOOKS)
      .filter((look) => LOOKS[look]!.every((line) => has.has(line)))
      .map((look) => `${selector}: use ${look}`);
  });
}

test("no page or part writes out a look base.css shares", () => {
  const sheets = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((path) => path.endsWith(".css") && !path.endsWith("base.css") && path !== HOME);
  expect(sheets.length).toBeGreaterThan(0);
  expect(sheets.flatMap((path) => copies(readFileSync(join(SRC, path), "utf8")).map((copy) => `${path} ${copy}`))).toEqual([]);
});

test("a copy is caught, and base.css holds every look", () => {
  const base = readFileSync(join(import.meta.dirname, "base.css"), "utf8");
  expect(copies(base)).toEqual(Object.keys(LOOKS).map((look) => `.${look}: use ${look}`));
  expect(copies(".page__name {\n  font-family: var(--font-display);\n  font-size: var(--size-body);\n}")).toEqual([]);
});
