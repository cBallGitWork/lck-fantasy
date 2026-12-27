// @vitest-environment node
// Home's More, the streams past the picker's rows, in a real browser on the dev server: the size its picture draws (#807).
import { afterAll, beforeAll, expect, test } from "vitest";
import { WORDS } from "../src/screens/home/words";
import { PATHS } from "../src/paths";
import { core } from "../src/theme/core";
import { START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

let app: RunningApp;

beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);

afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

test("Home's More, a series live, is 14px as its picture draws it, not the quiet line's 12px", async () => {
  const page = await app.browser.newPage({ viewport: { width: 1440, height: 900 } });
  // On the dev server Home's made-up data has a series live.
  await page.goto(app.base + PATHS.home, { waitUntil: "commit" });
  const more = page.locator(".home__picker-head").getByRole("button", { name: WORDS.more });
  await more.waitFor({ timeout: 30_000 });
  expect(await more.evaluate((key) => getComputedStyle(key).fontSize)).toBe(`${core.size.sub}px`);
  await page.close();
}, 180_000);
