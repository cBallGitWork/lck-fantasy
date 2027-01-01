// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, test } from "vitest";
import { markOnceDrawn } from "./arrival";
import { HOLD_MS } from "./hold";

afterEach(() => {
  document.body.innerHTML = "";
  delete document.documentElement.dataset.drawn;
});

const drawn = () => "drawn" in document.documentElement.dataset;
/** Draws this as the whole page, and waits for it to be seen. */
const draw = async (html: string) => {
  document.body.innerHTML = html;
  await Promise.resolve();
};

test("a page is drawn once its top bar stands with no loading bars, and stays so", async () => {
  markOnceDrawn(document);
  expect(drawn()).toBe(false);
  await draw('<header class="top-bar"></header><div class="state-loading"></div>');
  expect(drawn()).toBe(false);
  await draw('<header class="top-bar"></header><h1>Home</h1>');
  expect(drawn()).toBe(true);
  await draw('<header class="top-bar"></header><div class="state-loading"></div>');
  expect(drawn()).toBe(true);
});

test("index.html holds a page over a switch of region as long as one is held over a link", () => {
  expect(readFileSync(join(import.meta.dirname, "../../index.html"), "utf8")).toContain(`animation: page-held ${HOLD_MS / 1000}s;`);
});
