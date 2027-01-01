// @vitest-environment node
// What stands on screen between two pages with a slow server, frame by frame, which only a real browser shows (plate.md,
// States: Loading; Craig, 31 Dec 2026): the page you were on, until the next can draw.
import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "vitest";
import { REGION } from "../shared/region";
import { HOLD_MS } from "../src/app/hold";
import { insideRegion, PATHS, SCREEN_NAME, tabTitle } from "../src/paths";
import { WORDS } from "../src/parts/words";
import { START_TIMEOUT, startApp, type RunningApp } from "./support/browser";
import { signedIn, SLOW_CONVEX_URL, slowConvex, type Answers } from "./support/slowConvex";

/** The first load waits for the dev server to bundle; a page drawn once is quick. */
const DRAWN = { timeout: 30_000 };
/** A server slow enough to see, its answer well inside the hold; and one slower than the hold. */
const SLOW_MS = 400;
const TOO_SLOW_MS = HOLD_MS + 1500;

let app: RunningApp;

beforeAll(async () => {
  app = await startApp("lck,lec", SLOW_CONVEX_URL);
  // Every page's script bundled once, so a test times the server's answers and nothing else.
  const { page } = await open(PATHS.stats);
  for (const name of [REGION.name, WORDS.rules, SCREEN_NAME.stats]) {
    await follow(page, name);
    await page.waitForTimeout(HOLD_MS * 2);
  }
  await page.close();
}, START_TIMEOUT * 3);

afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

/** What one frame showed. */
interface Frame {
  at: number;
  path: string;
  title: string;
  h1: string;
  bars: boolean;
  lit: string;
}

/** A season with nothing stored: each page still has its head. */
const NOTHING_STORED: Answers = (query) => (query === "signIn/providers:signInOpen" ? [] : null);

async function open(path: string, { late = SLOW_MS, answers = NOTHING_STORED, manager = false }: { late?: number; answers?: Answers; manager?: boolean } = {}) {
  const page = await app.browser.newPage({ viewport: { width: 1440, height: 900 } });
  if (manager) await signedIn(page);
  await page.addInitScript(() => {
    const frames: unknown[] = [];
    Object.assign(window, { frames });
    const look = () => {
      // Before the app has started there is no page to see.
      if (document.querySelector(".top-bar"))
        frames.push({
          at: performance.now(),
          path: location.pathname,
          title: document.title,
          h1: document.querySelector("h1")?.textContent ?? "",
          bars: document.querySelector(".state-loading") !== null,
          lit: document.querySelector(".top-bar__item--on")?.textContent ?? "",
        });
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const server = { late };
  const asked = await slowConvex(page, answers, () => server.late);
  await page.goto(app.base + path, { waitUntil: "commit" });
  // Read from the frames kept: bars up for `SLOW_MS` can come and go between two of Playwright's own looks, which grow 500ms apart.
  await page.waitForFunction(
    () => {
      const { frames = [] } = window as unknown as { frames?: Frame[] };
      return frames.some((frame) => frame.bars) && !frames.at(-1)!.bars;
    },
    undefined,
    DRAWN,
  );
  return { page, asked, server };
}

const follow = (page: Page, name: string) => page.locator("a.top-bar__item", { hasText: new RegExp(`^${name}$`) }).click();
/** Each frame since `from`, which the page itself timed. */
const framesSince = (page: Page, from: number) => page.evaluate((at) => (window as unknown as { frames: Frame[] }).frames.filter((frame) => frame.at >= at), from);
const now = (page: Page) => page.evaluate(() => performance.now());
/** What stood on screen, each once, in order. */
const shown = (frames: Frame[], what: (frame: Frame) => string) => frames.map(what).filter((is, i, all) => is !== all[i - 1]);
const HUB_EMPTY = "No series yet";

test("the page you are on stays up till the next can draw, then gives way in one step, its key in the bar underlined at once", async () => {
  const { page, asked } = await open(PATHS.stats);
  const before = asked.length;
  const from = await now(page);
  await follow(page, REGION.name);
  await page.getByRole("heading", { level: 1, name: HUB_EMPTY }).waitFor(DRAWN);
  await page.waitForTimeout(200);
  const frames = await framesSince(page, from);
  expect(shown(frames, ({ h1, title, bars }) => `${h1} | ${title} | ${bars}`)).toEqual([`Stats | ${tabTitle(SCREEN_NAME.stats)} | false`, `${HUB_EMPTY} | ${tabTitle(SCREEN_NAME.hub)} | false`]);
  // The bar answers the tap long before the server does.
  const lit = frames.find((frame) => frame.lit === REGION.name)!;
  const drawn = frames.find((frame) => frame.h1 === HUB_EMPTY)!;
  expect(lit.h1).toBe(SCREEN_NAME.stats);
  expect(drawn.at - lit.at).toBeGreaterThan(SLOW_MS / 2);
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("H1");
  // Read out of sight, then drawn: each query is still asked once.
  const queries = asked.slice(before);
  expect(queries.length).toBeGreaterThan(0);
  expect(queries).toEqual([...new Set(queries)]);
  await page.close();
}, 90_000);

test("past the hold the next page opens on its own title over quiet bars, never an empty page", async () => {
  const { page, server } = await open(PATHS.stats);
  server.late = TOO_SLOW_MS;
  const from = await now(page);
  await follow(page, REGION.name);
  await page.getByRole("heading", { level: 1, name: HUB_EMPTY }).waitFor(DRAWN);
  const frames = await framesSince(page, from);
  expect(shown(frames, ({ h1, bars }) => `${h1} | ${bars}`)).toEqual(["Stats | false", `${SCREEN_NAME.hub} | true`, `${HUB_EMPTY} | false`]);
  const waited = frames.find((frame) => frame.bars)!.at - from;
  expect(waited).toBeGreaterThan(HOLD_MS - 100);
  expect(waited).toBeLessThan(TOO_SLOW_MS);
  expect(frames.find((frame) => frame.bars)!.title).toBe(tabTitle(SCREEN_NAME.hub));
  await page.close();
}, 90_000);

test("a first visit opens on the page's title over quiet bars", async () => {
  const { page } = await open(PATHS.stats);
  const frames = await framesSince(page, 0);
  expect(shown(frames, ({ h1, title, bars }) => `${h1} | ${title} | ${bars}`)).toEqual([`Stats | ${tabTitle(SCREEN_NAME.stats)} | true`, `Stats | ${tabTitle(SCREEN_NAME.stats)} | false`]);
  await page.close();
}, 90_000);

test("a second link followed while the first is on its way wins, and the first page never shows", async () => {
  const { page } = await open(PATHS.stats);
  const from = await now(page);
  await follow(page, REGION.name);
  await page.waitForTimeout(SLOW_MS / 4);
  await follow(page, WORDS.rules);
  await page.getByRole("heading", { level: 1, name: WORDS.rules }).waitFor(DRAWN);
  await page.waitForTimeout(HOLD_MS * 1.5);
  expect(shown(await framesSince(page, from), ({ h1 }) => h1)).toEqual([SCREEN_NAME.stats, WORDS.rules]);
  expect(new URL(page.url()).pathname).toBe(insideRegion(PATHS.help, "/lck"));
  await page.close();
}, 90_000);

test("a page that sends a manager on is never seen: with no team, Home is passed over for Pick your squad", async () => {
  const answers: Answers = (query, args) => (query === "signIn/store:hasTeam" ? false : NOTHING_STORED(query, args));
  const { page } = await open(PATHS.stats, { manager: true, answers });
  const from = await now(page);
  await page.locator(".top-bar__word").click();
  await page.waitForURL(`**${PATHS.createTeam}`, DRAWN);
  await page.getByRole("heading", { level: 1, name: SCREEN_NAME.createTeam }).waitFor(DRAWN);
  expect(shown(await framesSince(page, from), ({ h1 }) => h1)).toEqual([SCREEN_NAME.stats, SCREEN_NAME.createTeam]);
  await page.close();
}, 90_000);

/** The page an address opens on, loaded anew by a switch of region: whether the last page is still in front, and the bars behind it, frame by frame. */
const switched = (page: Page) =>
  page.evaluate(
    (ms) =>
      new Promise<{ held: boolean; bars: boolean }[]>((done) => {
        const seen: { held: boolean; bars: boolean }[] = [];
        const look = () => {
          const held = document.getAnimations().some((a) => (a.effect as KeyframeEffect | null)?.pseudoElement === "::view-transition-old(root)");
          seen.push({ held, bars: document.querySelector(".state-loading") !== null || !document.querySelector(".top-bar") });
          if (performance.now() < ms) requestAnimationFrame(look);
          else done(seen);
        };
        requestAnimationFrame(look);
      }),
    HOLD_MS + 3000,
  );

test("a switch of region keeps the page you are on in front till the new one is drawn", async () => {
  const { page, server } = await open(insideRegion(PATHS.stats, "/lck"));
  // Loaded once, so the script is at hand and only the server is slow.
  await page.goto(app.base + insideRegion(PATHS.stats, "/lec"));
  await page.locator("html[data-drawn]").waitFor(DRAWN);
  server.late = SLOW_MS;
  await page.locator(".top-bar__region", { hasText: "LCK" }).click({ noWaitAfter: true });
  await page.waitForURL("**/lck", { waitUntil: "commit" });
  const frames = await switched(page);
  expect(frames.some(({ held }) => held)).toBe(true);
  // Never the bars with nothing in front of them, and let go once drawn.
  expect(frames.filter(({ held, bars }) => bars && !held)).toEqual([]);
  expect(frames.at(-1)).toEqual({ held: false, bars: false });
  await page.close();
}, 90_000);
