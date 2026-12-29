// @vitest-environment node
// Bare flol.gg's chooser (spec/16) on a phone, in a real browser, on a site that opens both regions: each half's week of
// series, `Best of 3` written out (spec/12-pages.md), fits the half, and the page doesn't scroll sideways (#1155).
import { expect, test } from "vitest";
import { PATHS } from "../src/paths";
import { overflows, START_TIMEOUT, startApp } from "./support/browser";

/** The regions a site opens where bare flol.gg is the chooser. */
const BOTH_REGIONS = "lck,lec";
/** The phone widths the regression pack runs (SQ-821). */
const PHONES = [320, 390] as const;

test("on a phone the chooser's series fit their half, Best of 3 and all, with no sideways scroll", async () => {
  const app = await startApp(BOTH_REGIONS);
  try {
    const faults: string[] = [];
    for (const width of PHONES) {
      const page = await app.browser.newPage({ viewport: { width, height: 844 } });
      await page.goto(app.base + PATHS.home, { waitUntil: "networkidle" });
      // Both halves' weeks, the picture's fixtures.
      await page.locator(".chooser__series").nth(1).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const over = await overflows(page);
      if (over) faults.push(`at ${width}: ${over}`);
      const past = await page.locator(".chooser__week").evaluateAll((weeks) =>
        weeks.flatMap((week) => [...week.querySelectorAll("td")].filter((td) => td.getBoundingClientRect().right > week.getBoundingClientRect().right + 1).map((td) => td.textContent)),
      );
      faults.push(...past.map((cell) => `at ${width}: ${cell} past its week`));
      expect(await page.locator(".chooser__series").first().textContent(), `at ${width}`).toContain("Best of 3");
      await page.close();
    }
    expect(faults).toEqual([]);
  } finally {
    await app.close();
  }
}, START_TIMEOUT * 2);
