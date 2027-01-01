// @vitest-environment node
// What only a real browser shows, where the router runs as a visitor's does (in node it takes its server path): a trailing
// slash opens the page, a page change moves focus and names the tab, a page that fails keeps the top bar, Enter sends a form, focus is never lost, and a preview keeps its height.
import type { Locator, Page } from "@playwright/test";
import type { AnyRouter } from "@tanstack/react-router";
import { afterAll, beforeAll, expect, test } from "vitest";
import { REGION } from "../shared/region";
import { SAMPLE_MANAGER, SIGNED_IN } from "../src/fixtures/competition";
import { NAME_MAX } from "../src/screens/settings/fixtures";
import { CLOSE, COPY, PAGE_FAILED, WORDS } from "../src/parts/words";
import { moreRoles, WORDS as COMPARE_WORDS } from "../src/screens/compare/words";
import { NEW_LEAGUE, PICTURE_LEAGUE_ID } from "../src/screens/leagues/fixtures";
import { DELETED } from "../src/screens/leagues/otherLeagues";
import { WORDS as LEAGUE_WORDS } from "../src/screens/leagues/words";
import { gamesOf } from "../src/screens/series/words";
import { COMPARE_WITH_SEARCH, compareGo, insideRegion, leagueGo, leagueJoinGo, PATHS, pathTo, profileGo, SCREEN_NAME, seriesGo, tabTitle } from "../src/paths";
import { pageDrawn, START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

/** The first load waits for the dev server to bundle; a page drawn once is quick. */
const DRAWN = { timeout: 30_000 };

let app: RunningApp;

beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);

afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

async function open(path: string): Promise<Page> {
  const page = await app.browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(app.base + path, { waitUntil: "commit" });
  await pageDrawn(page, DRAWN.timeout);
  return page;
}

/** A path's whole address on the dev server, which opens the LCK. */
const inLck = (path: string) => app.base + insideRegion(path, "/lck");

const followInTopBar = (page: Page, name: string) => page.locator(".top-bar").getByRole("link", { name, exact: true }).click();
const pageHeading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });

test("a page typed with a trailing slash opens at its one address (UI-042, UI-804)", async () => {
  // Home first: a later wait is then for the page, not for the dev server's first bundle.
  await (await open(PATHS.home)).close();
  const page = await open(`${PATHS.stats}/`);
  await pageHeading(page, SCREEN_NAME.stats).waitFor(DRAWN);
  expect(page.url()).toBe(inLck(PATHS.stats));
  await page.close();
}, 180_000);

test("each page opens in its region: the typed address gains `/lck`, a link keeps it, and Back returns (#738)", async () => {
  const page = await open(`${PATHS.stats}?`);
  await pageHeading(page, SCREEN_NAME.stats).waitFor(DRAWN);
  expect(page.url()).toMatch(new RegExp(`^${inLck(PATHS.stats)}\\??$`));
  await followInTopBar(page, SCREEN_NAME.home);
  await drawnAt(page, PATHS.home);
  // The league's own page reads as its league in the bar: `LCK` here.
  await followInTopBar(page, REGION.name);
  await drawnAt(page, PATHS.hub);
  expect(page.url()).toBe(inLck(PATHS.hub));
  await page.goBack();
  await drawnAt(page, PATHS.home);
  expect(page.url()).toBe(inLck(PATHS.home));
  await expect.poll(() => page.evaluate(() => document.activeElement?.textContent)).toBe(REGION.name);
  await page.close();
}, 180_000);

test("My profile, first under the team's name, opens your own page with no Follow, marked there, and Back returns (UI-1386)", async () => {
  const page = await open(PATHS.leagues);
  const name = page.getByRole("button", { name: SIGNED_IN });
  await name.click();
  const items = page.locator(".top-bar .menu__list a");
  expect(await items.allInnerTexts()).toEqual([WORDS.myProfile, SCREEN_NAME.settings, SCREEN_NAME.help]);
  await items.first().click();
  await pageHeading(page, SIGNED_IN).waitFor(DRAWN);
  expect(page.url()).toBe(inLck(pathTo(profileGo(SAMPLE_MANAGER.id))));
  expect(await page.locator(".profile__follow, .foot-bar").count()).toBe(0);
  await name.click();
  expect(await page.locator('.top-bar .menu__list [aria-current="page"]').allInnerTexts()).toEqual([WORDS.myProfile]);
  await page.goBack();
  await pageHeading(page, SCREEN_NAME.leagues).waitFor(DRAWN);
  expect(page.url()).toMatch(new RegExp(`^${inLck(PATHS.leagues)}`));
  await page.close();
}, 180_000);

test("a team's name too long for the top bar is cut with its ▾ still showing, on the logo's row, its menu inside the window (UI-1387)", async () => {
  const page = await open(PATHS.leagues);
  await page.locator(".top-bar__name").evaluate((name, long) => (name.textContent = long), "W".repeat(NAME_MAX));
  const key = page.locator("button.top-bar__me");
  await key.click();
  for (const width of [320, 390, 700, 1241, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    const seen = await key.evaluate((el) => {
      const box = (e: Element) => e.getBoundingClientRect();
      const [cut, arrow] = [...el.children] as [HTMLElement, HTMLElement];
      const [bar, logo, list] = [".top-bar", ".top-bar__word", ".top-bar .menu__list"].map((s) => box(document.querySelector(s)!)) as [DOMRect, DOMRect, DOMRect];
      return {
        cut: cut.scrollWidth > cut.clientWidth,
        arrowShows: box(arrow).width > 0 && box(arrow).left >= box(cut).right && box(arrow).right <= Math.min(box(el).right, bar.right) + 1,
        onLogoRow: box(el).top < logo.bottom,
        menuInside: list.left >= 0 && list.right <= innerWidth,
      };
    });
    // This site opens one region, so a wide window has no switcher and may have room for the whole name.
    expect(seen, `${width}`).toEqual({ cut: width <= 390 || seen.cut, arrowShows: true, onLogoRow: true, menuInside: true });
  }
  await page.close();
}, 180_000);

test("a page that loads first hands its focus to the page that takes its place, and takes none on the first visit (WCAG 2.4.3)", async () => {
  const page = await open(PATHS.home);
  const focused = () => page.evaluate(() => document.activeElement?.textContent);
  /** Presses a key without giving it focus, as an answer arriving does. */
  const press = (name: string) => page.getByRole("button", { name, exact: true }).evaluate((key: HTMLElement) => key.click());
  const draw = async () => {
    await page.addScriptTag({ type: "module", url: "/tests/support/loadingPage.tsx" });
    await page.getByRole("button", { name: "Go", exact: true }).waitFor(DRAWN);
  };

  await draw();
  await press("Go");
  await expect.poll(focused).toBe("Loading page");
  await press("Load");
  await expect.poll(focused).toBe("Loaded page");

  await page.reload({ waitUntil: "commit" });
  await page.locator(".top-bar").waitFor(DRAWN);
  await draw();
  await press("Load");
  await pageHeading(page, "Loaded page").waitFor(DRAWN);
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await page.close();
}, 180_000);

test("the first visit to a page puts focus on its h1, and the tab never says No such page on the way (UI-027)", async () => {
  const page = await open(PATHS.home);
  await page.evaluate(() => {
    const titles: string[] = [];
    Object.assign(window, { titles });
    new MutationObserver(() => titles.push(document.title)).observe(document.head, { childList: true, characterData: true, subtree: true });
  });
  await followInTopBar(page, SCREEN_NAME.stats);
  await pageHeading(page, SCREEN_NAME.stats).waitFor(DRAWN);
  // Focus moves a frame after the page draws.
  await page.waitForTimeout(500);
  expect.soft(await page.evaluate(() => document.activeElement?.tagName)).toBe("H1");
  const titles = await page.evaluate(() => (window as unknown as { titles: string[] }).titles);
  expect(titles.at(-1)).toBe(tabTitle(SCREEN_NAME.stats));
  expect(titles.filter((title) => title.startsWith("No such"))).toEqual([]);
  await page.close();
}, 180_000);

test("a link to a rule from another page lands on that rule, with focus there, and the window stays", async () => {
  const page = await open(PATHS.priceChanges);
  const link = page.locator('main a[href$="/help#prices"]').first();
  await link.waitFor(DRAWN);
  await link.click();
  const rule = page.locator("#prices");
  await rule.waitFor(DRAWN);
  await expect.poll(() => rule.evaluate((el) => document.activeElement === el)).toBe(true);
  // A scroll that focus made would come a frame later.
  await page.waitForTimeout(500);
  const top = await rule.evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(100);
  await page.close();
}, 180_000);

test("a page whose script doesn't load keeps the top bar and says so; Try again opens it once it can", async () => {
  const page = await open(PATHS.home);
  const statsScript = "**/screens/stats/index.tsx*";
  await page.route(statsScript, (route) => route.abort());
  await followInTopBar(page, SCREEN_NAME.stats);
  await pageHeading(page, PAGE_FAILED.title).waitFor(DRAWN);
  expect(await page.locator(".top-bar").count()).toBe(1);
  expect(await page.title()).toBe(tabTitle(SCREEN_NAME.stats));
  await page.unroute(statsScript);
  await page.getByRole("button", { name: WORDS.tryAgain }).click();
  await pageHeading(page, SCREEN_NAME.stats).waitFor(DRAWN);
  await page.close();
}, 180_000);

test("Enter in Join a league and Create a league does what their key does, and nothing while the key is off", async () => {
  const page = await open(PATHS.leagues);
  const sheet = (title: string) => page.getByRole("dialog", { name: title });
  await page.getByRole("button", { name: LEAGUE_WORDS.join }).click();
  const code = page.getByLabel(LEAGUE_WORDS.codeOrLink);
  await code.press("Enter");
  expect(await sheet(LEAGUE_WORDS.join).innerText()).not.toContain(LEAGUE_WORDS.noSuchCode);
  await code.fill("NOPE-0000");
  await code.press("Enter");
  await sheet(LEAGUE_WORDS.join).getByText(LEAGUE_WORDS.noSuchCode).waitFor(DRAWN);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: LEAGUE_WORDS.create }).click();
  const name = sheet(LEAGUE_WORDS.create).getByLabel(LEAGUE_WORDS.name);
  await name.fill(" ");
  await name.press("Enter");
  expect(await sheet(LEAGUE_WORDS.create).count()).toBe(1);
  await name.fill(NEW_LEAGUE.name);
  await name.press("Enter");
  await sheet(NEW_LEAGUE.name).waitFor(DRAWN);
  await page.close();
}, 180_000);

/** Fails unless focus lands on `target`: it moves a frame after the page draws. */
const expectFocus = (target: Locator, what: string) => expect.poll(() => target.evaluate((el) => el === document.activeElement), { message: `focus on ${what}` }).toBe(true);

test("deleting a league puts focus on the page's h1, by keys alone", async () => {
  const page = await open(`${PATHS.leagues}/${PICTURE_LEAGUE_ID}`);
  await page.getByRole("button", { name: LEAGUE_WORDS.admin }).press("Enter");
  await page.getByRole("button", { name: LEAGUE_WORDS.deleteLeague }).press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: LEAGUE_WORDS.deleteKey }).press("Enter");
  await page.waitForURL(inLck(PATHS.leagues), DRAWN);
  await expectFocus(pageHeading(page, LEAGUE_WORDS.title), "Leagues' h1");
  await page.close();
}, 180_000);

/** Waits for the router to have drawn `path`: the address changes before the page does. */
const drawnAt = (page: Page, path: string) =>
  page.waitForFunction(
    (at) => {
      const { status, resolvedLocation } = (window as unknown as { __TSR_ROUTER__: AnyRouter }).__TSR_ROUTER__.state;
      return status === "idle" && resolvedLocation?.href === at;
    },
    path,
    DRAWN,
  );

const openDeletedLeague = async () => {
  const [deleted] = DELETED;
  const page = await open(`${PATHS.leagues}/${deleted}`);
  await drawnAt(page, PATHS.leagues);
  return page;
};

test("a deleted league's address goes to your leagues (LG-819)", async () => {
  const page = await openDeletedLeague();
  expect(page.url()).toBe(inLck(PATHS.leagues));
  await page.close();
}, 180_000);

test("your leagues say the league was deleted, as its address gives way to them (LG-819, spec/08-leagues.md:80)", async () => {
  const page = await openDeletedLeague();
  expect(await page.locator(".toast").allInnerTexts()).toEqual([LEAGUE_WORDS.leagueDeleted]);
  await page.close();
}, 180_000);

test("Copy link copies a league's link and Copy code its code, and Open league closes the sheet of the league just made", async () => {
  const page = await open(`${PATHS.leagues}/${PICTURE_LEAGUE_ID}`);
  // A clipboard of the page's own, so a run never writes over the machine's.
  await page.evaluate(() => {
    const copied: string[] = [];
    Object.assign(window, { copied });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (words: string) => void copied.push(words) } });
  });
  const copied = () => page.evaluate(() => (window as unknown as { copied: string[] }).copied);
  const link = (code: string, league: string) => inLck(pathTo(leagueJoinGo(code, league)));

  // The open league's own Copy link first.
  await page.getByRole("button", { name: COPY.link }).click();
  await expect.poll(copied).toEqual([link(await page.locator(".leagues__code").innerText(), PICTURE_LEAGUE_ID)]);

  await page.getByRole("button", { name: LEAGUE_WORDS.create }).click();
  await page.getByRole("dialog").getByRole("button", { name: LEAGUE_WORDS.createKey, exact: true }).click();
  const made = page.getByRole("dialog", { name: NEW_LEAGUE.name });
  await made.getByRole("button", { name: LEAGUE_WORDS.copyCode }).click();
  await made.getByRole("button", { name: COPY.link }).click();
  await expect.poll(async () => (await copied()).slice(1)).toEqual([NEW_LEAGUE.code, link(NEW_LEAGUE.code, NEW_LEAGUE.code.toLowerCase())]);

  await made.getByRole("link", { name: LEAGUE_WORDS.openLeague }).click();
  await drawnAt(page, pathTo(leagueGo(NEW_LEAGUE.code.toLowerCase())));
  expect(await page.getByRole("dialog").count()).toBe(0);
  await page.close();
}, 180_000);

test("Compare opens with focus on the first key drawn: Close on the desk, Change in a phone's top row", async () => {
  const page = await open(pathTo(compareGo("faker")));
  await expectFocus(page.getByRole("button", { name: CLOSE }), "Close");
  // The phone's own Change comes first in its pinned row, and is hidden on the desk.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "commit" });
  const change = page.locator(".modal__act").getByRole("button", { name: COMPARE_WORDS.change });
  await change.waitFor(DRAWN);
  await expectFocus(change, "the phone's Change");
  await page.close();
}, 180_000);

test("a phone's More opens the pages its row doesn't hold; Esc and a press outside shut it, and a page chosen opens with it shut", async () => {
  const page = await open(PATHS.home);
  await page.setViewportSize({ width: 390, height: 844 });
  const bar = page.locator(".top-bar__items");
  const more = bar.getByRole("button", { name: WORDS.morePages });
  await more.waitFor(DRAWN);
  expect(await bar.getByRole("link").allTextContents()).toEqual([SCREEN_NAME.home, SCREEN_NAME.pickTeam, SCREEN_NAME.transfers, SCREEN_NAME.points]);
  const list = page.locator(".top-bar__more");
  await more.click();
  expect(await list.getByRole("link").allTextContents()).toEqual([SCREEN_NAME.leagues, SCREEN_NAME.stats, REGION.name, SCREEN_NAME.live, WORDS.rules]);
  await page.keyboard.press("Escape");
  expect(await list.count()).toBe(0);
  await expectFocus(more, "More");
  await more.click();
  await page.mouse.click(200, 700);
  await list.waitFor({ state: "detached" });
  await more.click();
  await list.getByRole("link", { name: SCREEN_NAME.stats, exact: true }).click();
  await page.waitForURL(`**${PATHS.stats}`);
  await list.waitFor({ state: "detached" });
  // On one of its pages More carries the underline, and that page's row is marked.
  await page.locator(".top-bar__item--on", { hasText: WORDS.morePages }).waitFor(DRAWN);
  await more.click();
  expect(await list.locator('[aria-current="page"]').textContent()).toBe(SCREEN_NAME.stats);
  await page.close();
}, 180_000);

test("Compare's two names step down together until each stands on one line, whatever its letters' widths", async () => {
  const page = await open(pathTo(compareGo("faker")));
  await page.locator(".compare__head[data-names]").waitFor(DRAWN);
  await page.evaluate(() => document.fonts.ready);
  /** Each name's type size and how many lines it stands on, with `name` in the second player's place. */
  const drawn = (name: string) =>
    page.locator(".compare__name").evaluateAll((names, text) => {
      names[1]!.firstChild!.nodeValue = text;
      window.dispatchEvent(new Event("resize"));
      return names.map((e) => ({ size: getComputedStyle(e).fontSize, lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) }));
    }, name);
  const [full] = await drawn("Chovy");
  for (const width of [1440, 1241, 720, 601]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ["Jojopyun", "ShowMaker", "SkewMond", "BrokenBlade"]) {
      const [first, second] = await drawn(name);
      expect([first!.lines, second!.lines], `${name} at ${width}`).toEqual([1, 1]);
      expect(first!.size, `${name} at ${width}`).toBe(second!.size);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  expect((await drawn("Jojopyun"))[1]).toEqual(full);
  expect((await drawn("ShowMaker"))[1]!.size).not.toBe(full!.size);
  await page.close();
}, 180_000);

test("Compare never loses focus: Change opens on the search, and picking the same player again gives it back to Change", async () => {
  const page = await open(pathTo(compareGo("faker")));
  const change = page.getByRole("button", { name: COMPARE_WORDS.change });
  const search = page.getByRole("searchbox");
  await change.press("Enter");
  await expectFocus(search, "the search");
  await page.getByRole("button", { name: moreRoles("mid") }).press("Enter");
  await expectFocus(search, "the search, more roles shown");
  const pickChovy = async () => {
    await search.fill("chovy");
    await page.locator(".compare__result--pick").press("Enter");
  };
  await pickChovy();
  await page.waitForURL(/with=chovy/, DRAWN);
  await change.press("Enter");
  await pickChovy();
  await expectFocus(change, "Change");
  await page.close();
}, 180_000);

test("picking Compare's second player leaves focus on Change once the page has caught up with the address naming him", async () => {
  const page = await open(pathTo(compareGo("faker")));
  const change = page.getByRole("button", { name: COMPARE_WORDS.change });
  await change.press("Enter");
  await page.locator(".compare__result--pick").press("Enter");
  await drawnAt(page, `${pathTo(compareGo("faker"))}?${COMPARE_WITH_SEARCH}=chovy`);
  await expectFocus(change, "Change");
  await page.close();
}, 180_000);

test("a Series row opens on a tap and by its arrow from the keyboard, and shuts again; a name in it opens his card instead", async () => {
  const page = await open(pathTo(seriesGo("w3-sat-1")));
  const arrow = page.getByRole("button", { name: gamesOf("Mid") });
  const opened = page.locator(".series__more");
  await arrow.press("Enter");
  await opened.waitFor(DRAWN);
  await arrow.press("Enter");
  await opened.waitFor({ ...DRAWN, state: "detached" });
  await page.locator(".series__st", { has: arrow }).locator(".series__tot").first().click();
  await opened.waitFor(DRAWN);
  await page.getByRole("link", { name: /Chovy/ }).click();
  await page.waitForURL(/\/player\/chovy/, DRAWN);
  await page.close();
}, 180_000);
