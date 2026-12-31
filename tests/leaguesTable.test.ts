// @vitest-environment node
// A league's table in a real browser (spec/08, The Leagues page; Craig, 31 Dec 2026): Rank, Team, Total and `›` in view with
// no sideways scroll at any desk width, the tier's word then the Captain's crest giving way; a press anywhere on a row
// opens that manager's page; and Find me brings your row into view, on the page already open too.
import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "vitest";
import { DEV_STATES } from "../src/app/devStates";
import { WORDS } from "../src/screens/leagues/words";
import { START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

/** Desk widths either side of each change in the page: the narrowest, one column's widest, two columns' narrowest, and up. */
const DESKS = [1001, 1100, 1240, 1241, 1255, 1300, 1340, 1440];
const HEIGHT = 800;
/** As long a team name as the season takes, with nowhere to break it. */
const LONGEST_NAME = "W".repeat(20);

let app: RunningApp;
beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);
afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

const stateUrl = (state: string) => DEV_STATES.find((s) => s.page === "leagues" && s.state === state)!.url;

async function open(state: string, width = 1440): Promise<Page> {
  const page = await app.browser.newPage({ viewport: { width, height: HEIGHT } });
  await page.goto(app.base + stateUrl(state), { waitUntil: "networkidle" });
  await page.locator(".leagues__table tbody tr").first().waitFor();
  return page;
}

const findMe = (page: Page) => page.getByRole("button", { name: WORDS.findMe }).click();

/** What is out of the table's box, over the next column, or cut, on any row. */
const tableFaults = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector(".leagues__body .table__fit")!;
    const { left, right } = box.getBoundingClientRect();
    const found = new Set<string>();
    if (box.scrollWidth > box.clientWidth) found.add(`scrolls ${box.scrollWidth - box.clientWidth}`);
    for (const row of box.querySelectorAll<HTMLTableRowElement>("tbody tr")) {
      const cells = [...row.cells].map((cell) => ({ name: cell.className, at: cell.getBoundingClientRect(), wide: cell.scrollWidth > cell.clientWidth }));
      for (const [i, { name, at, wide }] of cells.entries()) {
        if (at.left < left || at.right > right) found.add(`${name}: out of the table`);
        const next = cells[i + 1];
        if (next && at.right > next.at.left) found.add(`${name}: over ${next.name}`);
        if (wide) found.add(`${name}: wider than its column`);
      }
    }
    return [...found];
  });

/** Whether the first row shows the tier's word and the Captain's crest. */
const shows = (page: Page) =>
  page.evaluate(() => {
    const wide = (selector: string) => (document.querySelector(`.leagues__table tbody ${selector}`)?.getBoundingClientRect().width ?? 0) > 1;
    return { tierWord: wide(".leagues__tier-name"), tierCrest: wide(".leagues__c-tier .tier-crest"), captainCrest: wide(".leagues__captain-crest") };
  });

test("LG-1314: at every desk width each column is inside the table, on Overall's season, its Legend and Rise table and a private league, with 5-figure ranks, two Captains and the longest name", async () => {
  const faults: string[] = [];
  for (const [state, five] of [["overall", true], ["legend", true], ["league", false], ["remove-pick", false], ["member", false]] as const) {
    const page = await open(state);
    if (five) await findMe(page);
    await page.evaluate((name) => (document.querySelector(".leagues__table tbody .leagues__team")!.textContent = name), LONGEST_NAME);
    for (const width of DESKS) {
      await page.setViewportSize({ width, height: HEIGHT });
      faults.push(...(await tableFaults(page)).map((fault) => `${state} at ${width}: ${fault}`));
    }
    await page.close();
  }
  expect(faults).toEqual([]);
}, 120_000);

test("LG-1314: as the table narrows the tier's word goes first, its crest staying and the word still read out, then the Captain's crest", async () => {
  const page = await open("overall");
  expect(await shows(page)).toEqual({ tierWord: true, tierCrest: true, captainCrest: true });
  await page.setViewportSize({ width: 1340, height: HEIGHT });
  expect(await shows(page)).toEqual({ tierWord: false, tierCrest: true, captainCrest: true });
  await page.setViewportSize({ width: 1241, height: HEIGHT });
  expect(await shows(page)).toEqual({ tierWord: false, tierCrest: true, captainCrest: false });
  expect(await page.locator(".leagues__table tbody tr").first().ariaSnapshot()).toContain("Challenger");
  await page.close();
}, 60_000);

test("LG-1315: a press anywhere on a row opens that manager's page, with Cmd or Ctrl in a new tab; a row has one link, named by its team", async () => {
  const page = await open("league");
  const row = page.locator(".leagues__table tbody tr", { hasText: "Kiin Bean" });
  expect(await row.getByRole("link").allTextContents()).toEqual(["Kiin Bean"]);
  const [tab] = await Promise.all([page.context().waitForEvent("page"), row.locator(".leagues__c-week").click({ modifiers: ["ControlOrMeta"] })]);
  await tab.waitForURL(/\/manager\/tom-reid$/);
  await tab.close();
  expect(page.url()).toContain("/leagues/");
  const ground = () => row.evaluate((e) => getComputedStyle(e).backgroundColor);
  await page.mouse.move(0, 0);
  const still = await ground();
  await row.locator(".leagues__c-total").hover();
  expect(await ground()).not.toBe(still);
  await row.locator(".leagues__c-total").click();
  await page.waitForURL(/\/manager\/tom-reid$/);
  await page.close();
}, 60_000);

test("LG-1315: while the maker removes a manager, no row opens", async () => {
  const page = await open("remove-pick");
  expect(await page.locator(".leagues__table tbody").getByRole("link").count()).toBe(0);
  const at = page.url();
  await page.locator(".leagues__table tbody .leagues__c-total").nth(4).click();
  expect(page.url()).toBe(at);
  await page.close();
}, 60_000);

test("LG-043: Find me shows your row, on the page it turns to and on the page already open", async () => {
  for (const state of ["overall", "member"]) {
    const page = await open(state);
    const mine = page.locator(".leagues__table .leagues__mine");
    for (const press of ["first", "again"]) {
      await page.getByRole("button", { name: WORDS.findMe }).scrollIntoViewIfNeeded();
      await findMe(page);
      await mine.waitFor();
      const box = (await mine.boundingBox())!;
      expect(box.y, `${state}, ${press}`).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height, `${state}, ${press}`).toBeLessThanOrEqual(HEIGHT);
      expect(await mine.getByRole("link").evaluate((link) => link === document.activeElement), `${state}, ${press}`).toBe(true);
    }
    await page.close();
  }
}, 60_000);
