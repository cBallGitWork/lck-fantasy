// @vitest-environment node
// What a phone must show whole, which only a browser can lay out (Craig's week 1 playtest, 2 Jan 2027): both Captains in a
// league's table, a two-figure place clear of its crest and a stage's rounds on one line on Schedule, and a long name in a roster.
import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "vitest";
import { DEV_STATES } from "../src/app/devStates";
import { START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

const WIDTHS = [390, 360];
const HEIGHT = 780;

let app: RunningApp;
beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);
afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

async function open(name: string, state: string, width: number): Promise<Page> {
  const page = await app.browser.newPage({ viewport: { width, height: HEIGHT }, hasTouch: true, isMobile: true });
  await page.goto(app.base + DEV_STATES.find((s) => s.page === name && s.state === state)!.url, { waitUntil: "networkidle" });
  return page;
}

test("F107: with Double Captain both Captains' names show whole in a league's table", async () => {
  for (const width of WIDTHS) {
    const page = await open("leagues", "overall", width);
    const cut = await page.locator(".leagues__captain + .leagues__captain").first().evaluate((second) =>
      [...second.parentElement!.querySelectorAll(".leagues__captain-name")].map((name, i) => {
        name.textContent = ["Labrov", "ShowMaker"][i]!;
        return name.scrollWidth > name.clientWidth;
      }),
    );
    expect(cut, `${width}`).toEqual([false, false]);
    await page.close();
  }
}, 120_000);

test("F33 and F39: Schedule's rounds stay on one line, and a tenth place clears its crest", async () => {
  for (const width of WIDTHS) {
    const page = await open("lck-hub", "standings", width);
    const lines = await page.locator(".lck-hub__stages button").evaluateAll((keys) => {
      keys.at(-1)!.after(keys.at(-1)!.cloneNode(true));
      const whole = document.createElement("span");
      whole.className = "lck-hub__whole";
      whole.textContent = "Rounds 1-2";
      keys[0]!.replaceChildren(whole);
      return whole.getClientRects().length;
    });
    expect(lines, `${width}`).toBe(1);
    const gap = await page.locator(".lck-hub__rank").first().evaluate((rank) => {
      rank.textContent = "10";
      return rank.closest("tr")!.querySelector(".crest, .crest-disc")!.getBoundingClientRect().left - rank.getBoundingClientRect().right;
    });
    expect(gap, `${width}`).toBeGreaterThanOrEqual(4);
    await page.close();
  }
}, 120_000);

test("F61: on a phone a long name in a roster shares its line with its team", async () => {
  for (const width of WIDTHS) {
    const page = await open("lck-hub", "teams", width);
    for (const long of ["SkewMond", "ShowMaker"]) {
      const [code, name] = await page.locator(".squad-table__name").first().evaluate((row, long) => {
        const nick = row.querySelector(".squad-table__nick")!;
        nick.textContent = long;
        return [nick.previousElementSibling!, nick].map((part) => part.getBoundingClientRect().bottom);
      }, long);
      expect(Math.abs(code! - name!), `${long} at ${width}`).toBeLessThan(8);
    }
    await page.close();
  }
}, 120_000);

test("AC-1033: a phone's row keeps season points clear of two series, the price and his news, on all three squad pages", async () => {
  const faults: string[] = [];
  for (const [name, state] of [["pick-team", "slots"], ["transfers", "transfers"], ["transfers", "bought"], ["front-door", "part"], ["front-door", "part-ahead"]] as const) {
    for (const width of WIDTHS) {
      const page = await open(name, state, width);
      const met = await page.locator(".starter-slot:has(.starter-slot__pts)").evaluateAll((rows) =>
        rows.flatMap((row, i) => {
          const pts = row.querySelector(".starter-slot__pts")!;
          pts.textContent = "Season 120";
          const box = (el: Element) => {
            const words = document.createRange();
            words.selectNodeContents(el);
            return words.getBoundingClientRect();
          };
          const list = row.querySelector(".starter-slot__series");
          // Two series on two days, as a real week has them, each code length in turn: one that just fits is the one that meets his points.
          return ["T1", "KRX", "MKOI"].flatMap((code) => {
            if (list?.firstElementChild) {
              list.replaceChildren(list.firstElementChild, list.firstElementChild.cloneNode(true));
              for (const opponent of list.querySelectorAll(".starter-slot__opponent")) opponent.textContent = code;
              for (const day of list.querySelectorAll(".starter-slot__day")) day.textContent = "29/04";
            }
            const his = box(pts);
            return [...row.querySelectorAll(".starter-slot__series > li, .starter-slot__role-name, .starter-slot__tag, .starter-slot__note, .starter-slot__names, .starter-slot__figures b, .starter-slot__weeks")]
              .filter((el) => {
                const other = box(el);
                return other.width > 0 && his.left < other.right + 4 && other.left < his.right + 4 && his.top < other.bottom - 1 && other.top < his.bottom - 1;
              })
              .map((el) => `row ${i}, ${code}: ${el.className || "series"}`);
          });
        }),
      );
      expect(await page.locator(".starter-slot__pts").count(), `${name} ${state}`).toBeGreaterThan(0);
      faults.push(...met.map((fault) => `${name} ${state} at ${width}, ${fault}`));
      await page.close();
    }
  }
  expect(faults).toEqual([]);
}, 120_000);
