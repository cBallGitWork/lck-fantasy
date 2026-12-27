// @vitest-environment node
import { expect, test } from "vitest";
import { cssFile, cssRule } from "../testing/css";
import { html, noop } from "../testing/render";
import { SideOver, Warning } from ".";

// What Transfers gave the shared parts (approved/transfers/, What binds 8 and 24).

test("a page's right column is a plain column beside the page, and hidden in a narrower window until it is opened over it", () => {
  // A server render has a desk's window: open or shut, it is the page's own column and no pop-up.
  for (const open of [true, false]) {
    expect(html(<SideOver open={open} label="Players" onClose={noop} className="page__side">list</SideOver>)).toBe('<div class="side-over page__side">list</div>');
  }
  const [desk = "", narrow = ""] = cssFile(import.meta.dirname, "frame/SideOver.css").split("@media (max-width: 1240px)");
  expect(desk).not.toContain("{");
  // `:not` outweighs the display the page's own class gives the column.
  expect(cssRule(narrow, ".side-over:not(.side-over--open)")).toContain("display: none;");
  expect(cssRule(narrow, ".side-over--open")).toMatch(/position: fixed;\s*inset: 0;/);
});

test("a warning is said aloud as it comes; one known from the start, on a row or round a price, waits to be read", () => {
  expect(html(<Warning>Sell a player first</Warning>)).toMatch(/^<p class="warning" role="alert"><svg.*<span>Sell a player first<\/span><\/p>$/s);
  expect(html(<Warning kind="small">Max 2 from T1</Warning>)).toMatch(/^<p class="warning warning--small"><svg/);
  expect(html(<Warning kind="figure">₩18.5m</Warning>)).toMatch(/^<span class="warning warning--figure"><svg/);
  const css = cssFile(import.meta.dirname, "display/Warning.css");
  expect(cssRule(css, ".warning")).toMatch(/background: var\(--plate\);\s*color: var\(--warn\);/);
});
