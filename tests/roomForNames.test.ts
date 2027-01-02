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

test("AC-1034: on Home a bench player's shirt and series stand in line with the starters over them", async () => {
  for (const width of [1440, 1100]) {
    const page = await open("/lck?state=idle", width);
    const lefts = await page.evaluate(() => {
      const left = (e: Element) => Math.round(e.getBoundingClientRect().left);
      return {
        shirts: [...document.querySelectorAll(".starter-slot .shirt-tile")].map(left),
        series: [...document.querySelectorAll(".starter-slot__series")].map(left),
        bench: [...document.querySelectorAll(".bench-row")].map((row) => [left(row.querySelector(".shirt-tile")!), left(row.querySelector(".opponents")!)]),
      };
    });
    expect(lefts.bench, `${width}`).toHaveLength(2);
    // The first is under the second to fourth starters, the next under the fifth to seventh.
    for (const [i, [shirt, series]] of lefts.bench.entries()) {
      expect(Math.abs(shirt! - lefts.series[1 + 3 * i]!), `${width} shirt ${i}`).toBeLessThanOrEqual(2);
      expect(Math.abs(series! - lefts.series[3 + 3 * i]!), `${width} series ${i}`).toBeLessThanOrEqual(2);
    }
    await page.close();
  }
}, 120_000);

test("AC-1035: the longest name, code and score stay inside a bench row, at every width a desk draws it", async () => {
  for (const url of ["/lck?state=idle", "/lck/points?view=rift", "/lck/pick-team?state=pick"]) {
    await Promise.all(
      [1440, 1241, 1240, 1001, 1000, 601].map(async (width) => {
        const page = await open(url, width);
        await page.locator(".bench-row").nth(1).waitFor();
        const rows = await page.locator(".bench-row").evaluateAll((found, { name, code }) => {
          const words = (e: Element) => {
            const range = document.createRange();
            range.selectNodeContents(e);
            return range.getBoundingClientRect();
          };
          return found.map((row) => {
            row.querySelector(".player-name__name")!.textContent = name;
            for (const side of row.querySelectorAll(".opponents__side b")) side.textContent = code;
            const figure = row.querySelector(".bench-row__end, .bench-row__swap");
            const spoken = [row.querySelector(".player-name")!, ...row.querySelectorAll(".opponents__series")].map(words);
            return {
              past: Math.max(...spoken.map((box) => box.right)) - row.getBoundingClientRect().right,
              under: figure !== null && spoken.some((box) => { const f = figure.getBoundingClientRect(); return box.right > f.left && box.left < f.right && box.bottom > f.top + 2 && box.top < f.bottom - 2; }),
            };
          });
        }, LONGEST);
        expect(rows, `${url} ${width}`).toHaveLength(2);
        for (const row of rows) {
          expect(row.past, `${url} ${width}`).toBeLessThanOrEqual(0);
          expect(row.under, `${url} ${width}`).toBe(false);
        }
        await page.close();
      }),
    );
  }
}, 120_000);
