// @vitest-environment node
// The home page at bare flol.gg (spec/16; docs/design/approved/home-page/) in a real browser, on a site that opens both
// regions: at every width the look is drawn for, new, back and by invite only, nothing scrolls sideways (#1155), no words
// run past the window, and each league's series and names fit their places.
import { expect, test } from "vitest";
import { PATHS } from "../src/paths";
import { overflows, START_TIMEOUT, startApp } from "./support/browser";

/** The regions a site opens where bare flol.gg is its own page. */
const BOTH_REGIONS = "lck,lec";
/** The phones the regression pack runs (SQ-821), each side of the theme's three widths, and the pictures' desk. */
const WIDTHS = [320, 390, 600, 768, 1000, 1001, 1240, 1440] as const;
const STATES = ["", "?state=back", "?state=back-lec", "?state=spring", "?state=first"] as const;

test("the home page's words, names and series fit at every width, Best of 3 and all", async () => {
  const app = await startApp(BOTH_REGIONS);
  try {
    const faults: string[] = [];
    for (const width of WIDTHS) {
      for (const state of STATES) {
        const at = `at ${width}${state}`;
        const page = await app.browser.newPage({ viewport: { width, height: 844 } });
        await page.goto(app.base + PATHS.home + state, { waitUntil: "networkidle" });
        await page.locator(".chooser__series").nth(1).waitFor();
        await page.evaluate(() => document.fonts.ready);
        const over = await overflows(page);
        if (over) faults.push(`${at}: ${over}`);
        const past = await page.evaluate(() => {
          const boxOf = (node: Node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return range.getBoundingClientRect();
          };
          const words = [...document.querySelectorAll(".chooser__say *, .chooser__door *, .chooser__key, .chooser__nick, .chooser__figure b, .chooser__series *, .chooser__half-head *")].filter((el) => !el.closest(".chooser__over"));
          const offWindow = words.filter((el) => {
            const { left, right, width: wide } = boxOf(el);
            return wide > 0 && (left < -1 || right > window.innerWidth + 1);
          });
          // A name in its slat: the slant itself takes a few pixels of its box.
          const LEAN = 4;
          const offSlat = [...document.querySelectorAll(".chooser__nick")].filter((el) => boxOf(el).width > (el.closest(".chooser__slat") as HTMLElement).offsetWidth + LEAN);
          return [...offWindow, ...offSlat].map((el) => el.textContent);
        });
        faults.push(...past.map((words) => `${at}: ${words} past its place`));
        expect(await page.locator(".chooser__half-week").first().textContent(), at).toContain("Best of 3");
        await page.close();
      }
    }
    expect(faults).toEqual([]);
  } finally {
    await app.close();
  }
}, START_TIMEOUT * 4);
