// @vitest-environment node
// The app in a real browser at a phone's widths and at 200% zoom on a 1440 desk (720 wide), which only a
// browser can lay out: Pick Team against its phone picture (approved/pick-team/390.png), and every approved
// state's top bar inside 320 (plate.md, The phone and Accessibility). The player card, the coach card and
// Transfers from a phone up to the narrow step, where their side column sits under the main.
import { createRequire } from "node:module";
import type { Browser, Page } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, expect, test } from "vitest";
import { DEV_STATES } from "../src/app/devStates";
import { PATHS } from "../src/paths";
import { measure } from "../src/theme";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test") as typeof import("@playwright/test");

/** The phone widths the regression pack runs (SQ-821), and 200% zoom on a 1440 desk. */
const PHONES = [320, 390] as const;
const ZOOMED = { width: 1440 / 2, height: 900 / 2 };
const PICK_TEAM = DEV_STATES.filter((s) => s.page === "pick-team");
/** Rift view's states: Card view has no phone picture yet, so the phone checks leave it out. */
const RIFT_VIEW = PICK_TEAM.filter((s) => s.state !== "cards");
/** Each page's first approved state, for the top bar. */
const PAGES = DEV_STATES.filter((s, i) => DEV_STATES.findIndex((t) => t.page === s.page) === i);

let server: ViteDevServer;
let browser: Browser;
let base: string;

beforeAll(async () => {
  server = await createServer({ logLevel: "silent", server: { port: 0, strictPort: false } });
  await server.listen();
  base = server.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? "";
  if (!base) throw new Error("The dev server gave no local URL");
  // The browser Playwright downloads, or the machine's Chrome where it has none (as shoot.mjs).
  browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function open(url: string, viewport: { width: number; height: number }): Promise<Page> {
  const page = await browser.newPage({ viewport });
  await page.goto(base + url, { waitUntil: "networkidle" });
  await page.locator(".top-bar").waitFor();
  return page;
}

/** How wide the page is: wider than the window means a sideways scroll. */
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test("Pick Team's Rift view at 320 and 390: no sideways scroll, and every key and link at least 44 each way", async () => {
  for (const width of PHONES) {
    for (const state of RIFT_VIEW) {
      const page = await open(state.url, { width, height: 844 });
      expect(await pageWidth(page), `${state.state} at ${width}`).toBe(width);
      const small = await page.evaluate((min) => {
        const targets = [...document.querySelectorAll<HTMLElement>("button, a[href]")].filter((e) => e.checkVisibility() && !e.closest(".page-frame__skip"));
        return targets
          .map((e) => ({ name: e.textContent?.trim() || e.getAttribute("aria-label"), box: e.getBoundingClientRect() }))
          .filter(({ box }) => box.width < min || box.height < min)
          .map(({ name, box }) => `${name} ${Math.round(box.width)}×${Math.round(box.height)}`);
      }, measure.targetPhone);
      expect(small, `${state.state} at ${width}`).toEqual([]);
      await page.close();
    }
  }
}, 120_000);

test("Pick Team at 200% zoom: one column, nothing over anything else, no sideways scroll", async () => {
  for (const state of PICK_TEAM) {
    const page = await open(state.url, ZOOMED);
    expect(await pageWidth(page), state.state).toBe(ZOOMED.width);
    // The board, the views, the buffs and the tapped player's card each stand clear of the others, and so
    // does each tile on the Rift.
    const groups = [[".page-head__views", ".pick-team__buffs", ".pick-team__rift, .pick-team__cards", ".player-panel"], [".pick-team__rift .tile"]];
    for (const selectors of groups) {
      const boxes = await page.evaluate((list) => {
        const found = list.length === 1 ? [...document.querySelectorAll(list[0] ?? "")] : list.map((s) => document.querySelector(s));
        return found.flatMap((e, i) => {
          if (!e) return [];
          const { left, right, top, bottom } = e.getBoundingClientRect();
          return [{ name: `${list[i] ?? list[0]} ${e.textContent?.slice(0, 16)}`, left, right, top, bottom }];
        });
      }, selectors);
      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          expect(overlap, `${state.state}: ${a.name} over ${b.name}`).toBe(false);
        }
      }
    }
    await page.close();
  }
}, 120_000);

/** The widths the cards and Transfers stand in one column at: phones, both steps, 200% zoom and a tablet. */
const ONE_COLUMN = [375, 414, measure.phone, measure.phone + 1, ZOOMED.width, 900, measure.narrow];

/** What can't be used on the page, or on the card over it: a sideways scroll, a key, link or tile with
 *  something else at its centre, and a name's or a table's words over what is beside them. */
async function unusable(page: Page): Promise<string[]> {
  return page.evaluate((phone) => {
    const card = document.querySelector("[role=dialog]");
    const found: string[] = [];
    for (const box of [document.documentElement, card?.closest(".modal")]) {
      if (box && box.scrollWidth > box.clientWidth) found.push(`${box.scrollWidth} wide in ${box.clientWidth}`);
    }
    const within = card ?? document.querySelector(".page-frame");
    for (const e of within?.querySelectorAll("button, a[href], [role=button]") ?? []) {
      if (!e.checkVisibility()) continue;
      e.scrollIntoView({ block: "center" });
      const { left, top, width, height } = e.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      if (!hit || !(e.contains(hit) || hit.contains(e))) found.push(`covered: ${e.getAttribute("aria-label") ?? e.textContent}`);
    }
    // Transfers' player list on a phone waits for its phone picture (plate.md, The phone).
    const undrawn = innerWidth < phone ? ".transfers__list *" : ":not(*)";
    for (const cell of within?.querySelectorAll("th, td, h1") ?? []) {
      if (cell.matches(undrawn)) continue;
      if (cell.scrollWidth > cell.clientWidth && getComputedStyle(cell).overflowX === "visible") found.push(`over its neighbour: ${cell.textContent}`);
    }
    return found;
  }, measure.phone);
}

test("the player card, the coach card and Transfers in one column: every tab and key can be pressed, no sideways scroll", async () => {
  const faults: string[] = [];
  for (const state of DEV_STATES.filter((s) => ["player-card", "coach-card", "transfers"].includes(s.page))) {
    const page = await open(state.url, ZOOMED);
    for (const width of ONE_COLUMN) {
      await page.setViewportSize({ width, height: ZOOMED.height });
      const at = `${state.page}/${state.state} at ${width}`;
      const isCard = state.page !== "transfers";
      // A card's tabs are pressed as a visitor does, and each tab's body is read; Transfers is read as it opens.
      const tabs = isCard ? await page.getByRole("dialog").getByRole("tab").all() : [];
      if (isCard) expect(tabs.length, at).toBeGreaterThan(0);
      else faults.push(...(await unusable(page)).map((fault) => `${at}: ${fault}`));
      for (const tab of tabs) {
        const pressed = await tab.click({ timeout: 2_000 }).then(() => true, () => false);
        if (!pressed) faults.push(`${at}: can't press ${await tab.textContent()}`);
        faults.push(...(await unusable(page)).map((fault) => `${at}: ${fault}`));
      }
    }
    await page.close();
  }
  expect(faults).toEqual([]);
}, 240_000);

/** Each wide page and what overflows it first: an element past the window's right whose parent isn't. */
async function overflows(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    if (document.documentElement.scrollWidth <= innerWidth) return null;
    const past = (e: Element) => e.getBoundingClientRect().right > innerWidth;
    const first = [...document.querySelectorAll("body *")].find((e) => past(e) && e.parentElement && !past(e.parentElement));
    return `${document.documentElement.scrollWidth} wide, from ${first?.tagName.toLowerCase()}.${first?.getAttribute("class") ?? ""}`;
  });
}

/** The routes with no approved picture, so no dev state: Privacy, Terms, Admin, and a page not found. */
const UNDRAWN = [PATHS.privacy, PATHS.terms, PATHS.admin, "/no-such-page"].map((url) => ({ page: url, state: "route", url }));

test("no page scrolls sideways: every route and approved state at 390, each page at 900 and 1024 (#592)", async () => {
  const wide: string[] = [];
  const every = [...DEV_STATES, ...UNDRAWN];
  const pages = [...PAGES, ...UNDRAWN];
  for (const [width, states] of [[390, every], [900, pages], [1024, pages]] as const) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    for (const state of states) {
      // The dev server now and then aborts a load mid-way (a reload while it re-bundles), leaving the page
      // blank: one more load before a missing top bar counts against the route.
      let drawn = false;
      for (let tries = 0; tries < 2 && !drawn; tries++) {
        await page.goto(base + state.url, { waitUntil: "load" });
        drawn = await page.locator(".top-bar").waitFor({ timeout: 15_000 }).then(() => true, () => false);
      }
      if (!drawn) {
        wide.push(`${state.page}/${state.state} at ${width}: no top bar`);
        continue;
      }
      await page.evaluate(() => document.fonts.ready);
      const over = await overflows(page);
      if (over) wide.push(`${state.page}/${state.state} at ${width}: ${over}`);
    }
    await page.close();
  }
  expect(wide).toEqual([]);
}, 480_000);

test("every page's top bar fits 320 and 200% zoom", async () => {
  const wide: string[] = [];
  for (const viewport of [{ width: 320, height: 640 }, ZOOMED]) {
    const page = await browser.newPage({ viewport });
    for (const state of PAGES) {
      await page.goto(base + state.url, { waitUntil: "networkidle" });
      const bar = await page.locator(".top-bar").evaluate((e) => e.scrollWidth);
      if (bar > viewport.width) wide.push(`${state.page}/${state.state} at ${viewport.width}: ${bar}`);
    }
    await page.close();
  }
  expect(wide).toEqual([]);
}, 240_000);
