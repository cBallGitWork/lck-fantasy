// @vitest-environment node
// Names, crests and a player's series keep their room, in a real browser on the dev server: no name cut or under his
// points, no crest's pale disc on a team's letters, no lineup row on a phone taller than the rest for its dates.
import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "vitest";
import { pageDrawn, START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

/** The longest name and the longest code either league has. */
const LONGEST = { name: "BrokenBlade", code: "MKOI" };

let app: RunningApp;

beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);

afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

async function open(url: string, width: number): Promise<Page> {
  const page = await app.browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(app.base + url, { waitUntil: "networkidle" });
  await pageDrawn(page, 30_000);
  return page;
}

test("AC-1005: on a phone every row of Home's lineup has its series on one line, from 390 to 320", async () => {
  for (const width of [390, 360, 320]) {
    const page = await open("/lck?state=idle", width);
    const lines = await page.locator(".starter-slot__series").evaluateAll((rows) => rows.map((row) => new Set([...row.children].map((one) => Math.round(one.getBoundingClientRect().top))).size));
    expect(lines, `${width}`).toEqual(Array(9).fill(1));
    await page.close();
  }
}, 120_000);

test("AC-1006: no crest stands on its team's letters in Points' and Pick Team's week of series", async () => {
  for (const url of ["/lck/points", "/lck/pick-team?state=pick"]) {
    const page = await open(url, 1440);
    const gaps = await page.locator(".series-mirror .crest-disc").evaluateAll((discs) =>
      discs.map((disc) => {
        const past = -parseFloat(getComputedStyle(disc, "::before").left);
        const box = disc.getBoundingClientRect();
        const before = disc.previousElementSibling?.matches(".series-mirror__code") ?? false;
        const letters = document.createRange();
        letters.selectNodeContents((before ? disc.previousElementSibling : disc.nextElementSibling)!);
        const code = letters.getBoundingClientRect();
        return (before ? box.left - code.right : code.left - box.right) - past;
      }),
    );
    expect(gaps.length, url).toBeGreaterThan(0);
    for (const gap of gaps) expect(gap, url).toBeGreaterThanOrEqual(2);
    await page.close();
  }
}, 120_000);

test("AC-1007: the longest name stands clear of his points in Points' side panel", async () => {
  const page = await open("/lck/points", 1440);
  const [name, points] = await page.locator(".points__card--side .points__card-head").first().evaluate((head, { name, code }) => {
    head.querySelector(".points__card-team")!.textContent = code;
    const handle = head.querySelector(".points__card-handle")!;
    handle.textContent = name;
    return [handle.getBoundingClientRect().right, head.querySelector(".points__sum")!.getBoundingClientRect().left];
  }, LONGEST);
  expect(name).toBeLessThan(points!);
  await page.close();
}, 120_000);

test("AC-1008: the longest name is whole in Transfers' bar while the bar has room", async () => {
  const page = await open("/lck/transfers?state=bought", 1440);
  const cut = await page.locator(".save-bar .transfers__swap").first().evaluate((swap, { name, code }) => {
    for (const team of swap.querySelectorAll(".player-name__team")) team.textContent = code;
    const names = [...swap.querySelectorAll(".transfers__swap-name")];
    for (const one of names) one.textContent = name;
    return names.map((one) => one.scrollWidth - one.clientWidth);
  }, LONGEST);
  expect(cut).toEqual([0, 0]);
  await page.close();
}, 120_000);
