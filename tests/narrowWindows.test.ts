// @vitest-environment node
// The app in a real browser at a phone's widths and at 200% zoom on a 1440 desk (720 wide), which only a
// browser can lay out: Pick Team's two views, Rift view and List view, whose phone picture is
// approved/pick-team/390.png (Rift view's is 390-rift.png), and every approved
// state's top bar inside 320 (plate.md, The phone and Accessibility). The player card, the coach card and
// Transfers from a phone up to the narrow step, where their side column sits under the main and Transfers' list
// under its squad.
import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "vitest";
import { DEV_STATES } from "../src/app/devStates";
import { PATHS } from "../src/paths";
import { pageKeys } from "../src/screens/leagues/Pager";
import { measure } from "../src/theme";
import { overflows, pageDrawn, START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

/** The phone widths the regression pack runs (SQ-821), and 200% zoom on a 1440 desk. */
const PHONES = [320, 390] as const;
const ZOOMED = { width: 1440 / 2, height: 900 / 2 };
/** Pick Team's states: `pick` and `swap` open Rift view, `slots` List view. */
const PICK_TEAM = DEV_STATES.filter((s) => s.page === "pick-team");
const LIST_VIEW = "slots";
/** Each page's first approved state, for the top bar. */
const PAGES = DEV_STATES.filter((s, i) => DEV_STATES.findIndex((t) => t.page === s.page) === i);

let app: RunningApp;

beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);

afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

/** The page as its new width draws it: two frames on, once React has swapped what a phone draws another way (usePhone.ts). */
const redrawn = (page: Page) => page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

async function open(url: string, viewport: { width: number; height: number }): Promise<Page> {
  const page = await app.browser.newPage({ viewport });
  await page.goto(app.base + url, { waitUntil: "networkidle" });
  await pageDrawn(page, 30_000);
  return page;
}

/** How wide the page is: wider than the window means a sideways scroll. */
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

/** The Rift's faults in Rift view: a tile over another, a tile off the map, or a C past its shirt, where the tile beside it would cover it. */
const riftFaults = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const box = (e: Element) => e.getBoundingClientRect();
    const name = (e: Element) => e.textContent?.slice(0, 16);
    const rift = document.querySelector(".pick-team__rift .week-rift");
    const tiles = [...document.querySelectorAll(".pick-team__rift .week-rift__tile, .pick-team__rift-bench :is(.rift-bench-row, .starter-slot)")];
    for (const [i, a] of tiles.entries()) {
      for (const b of tiles.slice(i + 1)) {
        const [p, q] = [box(a), box(b)];
        if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) found.push(`${name(a)} over ${name(b)}`);
      }
    }
    for (const tile of rift ? document.querySelectorAll(".pick-team__rift .week-rift__tile") : []) {
      const [t, r] = [box(tile), box(rift as Element)];
      if (t.left < r.left - 1 || t.right > r.right + 1 || t.top < r.top - 1 || t.bottom > r.bottom + 1) found.push(`${name(tile)} off the Rift`);
    }
    for (const mark of document.querySelectorAll(".pick-team__rift .week-rift__captain")) {
      const card = mark.closest(".shirt-tile");
      const [m, c] = [box(mark), card && box(card)];
      if (!c || m.left < c.left || m.right > c.right || m.top < c.top || m.bottom > c.bottom) found.push(`C past its tile: ${name(mark.closest(".week-rift__tile") ?? mark)}`);
    }
    return found;
  });

/** Every starter given the longest name in either league, which on a phone takes a second line. */
const longestNames = (page: Page) =>
  page.evaluate(() => {
    for (const name of document.querySelectorAll(".pick-team__rift .week-rift__name b")) name.textContent = "BrokenBlade";
  });

/** Bot made Captain, as a manager does it: his tile tapped, then Make Captain, on his card or, on a phone, his row in the foot. */
async function makeBotCaptain(page: Page) {
  await page.locator(".pick-team__rift .week-rift__tile").filter({ hasText: "Ruler" }).click();
  await page.getByRole("button", { name: "Make Captain" }).filter({ visible: true }).click();
}

test("Pick Team's Rift view and List view at 320 and 390: no sideways scroll, every key, tile and link at least 44 each way, and on the Rift no tile over another and a Bot Captain's C inside his tile", async () => {
  expect(PICK_TEAM.map((s) => s.state)).toEqual(["pick", LIST_VIEW, "swap"]);
  for (const width of PHONES) {
    for (const state of PICK_TEAM) {
      const page = await open(state.url, { width, height: 844 });
      const rift = state.state !== LIST_VIEW;
      // Each state opens the view it names.
      expect(await page.locator(rift ? ".pick-team__rift .rift-map" : ".pick-team__work .slot-row__slots").count(), `${state.state} at ${width}`).toBe(1);
      expect(await page.locator(rift ? ".pick-team__work .slot-row__slots" : ".pick-team__rift").count(), `${state.state} at ${width}`).toBe(0);
      // The phone's tiles, once the page has measured the window.
      if (rift) await page.locator(".pick-team__rift .week-rift__named").first().waitFor();
      expect(await pageWidth(page), `${state.state} at ${width}`).toBe(width);
      const small = await page.evaluate((min) => {
        const targets = [...document.querySelectorAll<HTMLElement>("button, a[href], [role=button]")].filter((e) => e.checkVisibility() && !e.closest(".page-frame__skip"));
        return targets
          .map((e) => ({ name: e.textContent?.trim() || e.getAttribute("aria-label"), box: e.getBoundingClientRect() }))
          .filter(({ box }) => box.width < min || box.height < min)
          .map(({ name, box }) => `${name} ${Math.round(box.width)}×${Math.round(box.height)}`);
      }, measure.targetPhone);
      expect(small, `${state.state} at ${width}`).toEqual([]);
      if (rift) expect(await riftFaults(page), `${state.state} at ${width}`).toEqual([]);
      // Bot and Support stand side by side: with the C on Bot, Support's tile must not cover it.
      if (state.state === "pick") {
        await makeBotCaptain(page);
        expect(await page.locator(".pick-team__rift .week-rift__captain").count(), `${state.state} at ${width}`).toBe(1);
        expect(await riftFaults(page), `${state.state} at ${width}, Bot Captain`).toEqual([]);
        expect(await pageWidth(page), `${state.state} at ${width}, Bot Captain`).toBe(width);
        await longestNames(page);
        expect(await riftFaults(page), `${state.state} at ${width}, long names`).toEqual([]);
      }
      await page.close();
    }
  }
}, 180_000);

test("Pick Team's Rift view and List view at 200% zoom: one column, nothing over anything else, no sideways scroll", async () => {
  for (const state of PICK_TEAM) {
    const page = await open(state.url, ZOOMED);
    expect(await pageWidth(page), state.state).toBe(ZOOMED.width);
    // The head, the squad (the Rift and its bench, or the list of nine), the tapped player's card, the buffs
    // and the week's series each stand clear of the others, and so does each of the nine tiles or rows.
    const rift = state.state !== LIST_VIEW;
    const groups = rift
      ? [[".deadline-head", ".pick-team__rift", ".pick-team__rift-bench", ".pick-team__card", ".pick-team__buffs", ".pick-team__series"], [".pick-team__work :is(.week-rift__tile, .rift-bench-row)"]]
      : [[".deadline-head", ".pick-team__work .squad-table", ".pick-team__card", ".pick-team__buffs", ".pick-team__series"], [".pick-team__work .squad-table__row"]];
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
      expect(boxes.length, `${state.state}: ${selectors.join()}`).toBeGreaterThanOrEqual(selectors.length === 1 ? 9 : selectors.length);
    }
    if (rift) expect(await riftFaults(page), state.state).toEqual([]);
    await page.close();
  }
}, 120_000);

/** The widths the cards, Compare and Transfers stand in one column at: phones, both steps, 200% zoom and a tablet. */
const ONE_COLUMN = [375, 414, measure.phone, measure.phone + 1, ZOOMED.width, 900, measure.narrow];

/** What can't be used on the page, or on the card over it: a sideways scroll, a key, link or tile with
 *  something else at its centre, and a name's or a table's words over what is beside them. */
async function unusable(page: Page): Promise<string[]> {
  return page.evaluate(() => {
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
    for (const cell of within?.querySelectorAll("th, td, h1") ?? []) {
      if (cell.scrollWidth > cell.clientWidth && getComputedStyle(cell).overflowX === "visible") found.push(`over its neighbour: ${cell.textContent}`);
    }
    return found;
  });
}

test("the player card, the coach card, Compare and Transfers in one column: every tab and key can be pressed, no sideways scroll", async () => {
  const faults: string[] = [];
  for (const state of DEV_STATES.filter((s) => ["player-card", "coach-card", "compare", "transfers"].includes(s.page))) {
    const page = await open(state.url, ZOOMED);
    for (const width of ONE_COLUMN) {
      await page.setViewportSize({ width, height: ZOOMED.height });
      await redrawn(page);
      const at = `${state.page}/${state.state} at ${width}`;
      const isCard = ["player-card", "coach-card"].includes(state.page);
      // A card's tabs are pressed as a visitor does, and each tab's body is read; Compare and Transfers are read as they open.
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

// Testers, 1 Jan 2027: in the last day before a deadline Transfers was wider than the phone, so taps missed.
test("Transfers in the last day before its deadline: the countdown beside the longest dated deadline, no sideways scroll", async () => {
  for (const width of [320, 360, 390, 440]) {
    const page = await open("/lck/transfers", { width, height: 844 });
    await page.evaluate(() => {
      const count = document.querySelector(".deadline-head__due-count");
      const when = document.querySelector(".deadline-head__due-when b");
      if (!count || !when) throw new Error("no deadline in the head");
      when.textContent = "Wed 28 Oct 10:45am";
      count.className = count.className.replace(/\S+--long/, "");
      count.innerHTML = "<span>23<small>h</small></span><span>45<small>m</small></span>";
    });
    expect(await pageWidth(page), `at ${width}`).toBe(width);
    await page.close();
  }
}, 60_000);

/** Every lineup row on a phone as [the shirt's left, the row's height], the starters' and the bench's. */
const lineupRows = (page: Page) =>
  page.evaluate(() => {
    const rows = (list: string) => [...document.querySelectorAll(list)].map((row) => [row.querySelector(".shirt-tile")?.getBoundingClientRect().left ?? -1, row.getBoundingClientRect().height] as const);
    return { starters: rows(".slot-row .starter-slot"), bench: rows(":is(.home__bench, .slot-bench) .starter-slot") };
  });

test("on a phone the bench is the starters' own row: its shirts in their column, its rows as tall, on Home, Pick Team, Points and Transfers", async () => {
  const pages = [["home", "/lck?state=idle"], ["pick-team", PICK_TEAM.find((s) => s.state === LIST_VIEW)?.url ?? ""], ["points", "/lck/points"], ["transfers", "/lck/transfers"]] as const;
  for (const [name, url] of pages) {
    const page = await open(url, { width: 390, height: 844 });
    if (name === "points") await page.getByRole("button", { name: /^List/ }).click();
    await page.locator(":is(.home__bench, .slot-bench) .starter-slot").first().waitFor();
    const { starters, bench } = await lineupRows(page);
    expect([starters.length, bench.length], name).toEqual([7, 2]);
    const [left, height] = starters[0] ?? [];
    for (const [benchLeft, benchHeight] of bench) {
      expect(benchLeft, `${name}: shirt`).toBe(left);
      expect(Math.abs(benchHeight - (height ?? 0)), `${name}: height`).toBeLessThanOrEqual(1);
    }
    await page.close();
  }
}, 120_000);

/** The routes with no approved picture, so no dev state: Privacy, Terms, Admin, and a page not found. */
const UNDRAWN = [PATHS.privacy, PATHS.terms, PATHS.admin, "/no-such-page"].map((url) => ({ page: url, state: "route", url }));

test("no page scrolls sideways: every route and approved state at 390, each page at 900 and 1024 (#592)", async () => {
  const wide: string[] = [];
  const every = [...DEV_STATES, ...UNDRAWN];
  const pages = [...PAGES, ...UNDRAWN];
  for (const [width, states] of [[390, every], [900, pages], [1024, pages]] as const) {
    const page = await app.browser.newPage({ viewport: { width, height: 844 } });
    for (const state of states) {
      // The dev server now and then aborts a load mid-way (a reload while it re-bundles), leaving the page
      // blank: one more load before a missing top bar counts against the route.
      let drawn = false;
      for (let tries = 0; tries < 2 && !drawn; tries++) {
        await page.goto(app.base + state.url, { waitUntil: "load" });
        drawn = await pageDrawn(page, 15_000).then(() => true, () => false);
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

/** An iPhone 16's window under Safari's bars. */
const IPHONE = { width: 393, height: 660 };
/** The box of the first element `selector` finds, its foot worked out. */
const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} isn't drawn`);
  return { top: box.y, foot: box.y + box.height };
};

// Craig, 28 Dec 2026: "on iPhone 16, some of the top elements are way too big on all pages".
test("AC-916: on an iPhone the top bar is two rows of 44, Stats' Price changes stays under it with a deadline or none, and Home's backdrop ends before Free transfers", async () => {
  const page = await open(PATHS.stats, IPHONE);
  const bar = await boxOf(page, ".top-bar");
  // Two rows a thumb can press, and the rules over and under the pages' own.
  expect(bar.foot - bar.top).toBeLessThanOrEqual(2 * measure.targetPhone + 3);
  expect((await boxOf(page, ".stats__changes")).top).toBeGreaterThanOrEqual(bar.foot);
  await page.evaluate(() => document.querySelector(".stats__scene")?.remove());
  expect((await boxOf(page, ".stats__changes")).top).toBeGreaterThanOrEqual(bar.foot);
  expect((await boxOf(page, ".stats__changes")).foot).toBeLessThanOrEqual((await boxOf(page, ".stats__head")).foot);
  await page.close();
  const home = await open(PATHS.home, IPHONE);
  expect((await boxOf(home, ".home__count-box .home__backdrop")).foot).toBeLessThanOrEqual((await boxOf(home, ".home__figures")).top + 1);
  await home.close();
}, 60_000);

const stateUrl = (page: string, state: string) => {
  const found = DEV_STATES.find((s) => s.page === page && s.state === state);
  if (!found) throw new Error(`no state ${page}/${state}`);
  return found.url;
};

// The phone testers' scan, 28 Dec 2026.
test("AC-917: on a phone Points fits 320, every Remove key and row that opens is on the page and 44 to tap, four stages stay in their cells, and an empty slot's tap brings the player list in", async () => {
  const points = await open(stateUrl("points", "points"), { width: 320, height: IPHONE.height });
  expect(await pageWidth(points)).toBe(320);
  await points.close();
  for (const [state, keys] of [["remove-pick", ".leagues__c-remove button"], ["league", ".leagues__table tbody tr"]] as const) {
    const leagues = await open(stateUrl("leagues", state), IPHONE);
    const boxes = await leagues.locator(keys).evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
    expect(boxes.length, state).toBeGreaterThan(0);
    for (const box of boxes) {
      expect(box.right, state).toBeLessThanOrEqual(IPHONE.width);
      expect(Math.min(box.width, box.height), state).toBeGreaterThanOrEqual(measure.targetPhone);
    }
    await leagues.close();
  }
  const hub = await open(stateUrl("lck-hub", "hub"), IPHONE);
  const cut = await hub.locator(".lck-hub__stages .view-toggle__key").evaluateAll((keys) => {
    const strip = keys[0]!.parentElement!;
    strip.append(keys[0]!.cloneNode(true));
    const all = [...strip.children] as HTMLElement[];
    ["LCK Cup", "Road to MSI", "Legend and Rise", "Playoffs"].forEach((name, i) => (all[i]!.textContent = name));
    return all.filter((key) => key.scrollWidth > key.clientWidth).map((key) => key.textContent);
  });
  expect(cut).toEqual([]);
  await hub.close();
  const door = await open(stateUrl("front-door", "front"), IPHONE);
  await door.getByRole("button", { name: /Mid/ }).first().click();
  await redrawn(door);
  expect((await boxOf(door, ".pick-team-signed-out__side")).top).toBeLessThan(IPHONE.height / 2);
  await door.close();
}, 60_000);

/** A long table's pages, Overall's in January being 14 or so: from its middle the pager has seven keys and Find me (#1240). */
const LONG_TABLE = 20;

test("AC-917: on a phone every key under a long table is on the page and 44 to tap, from its middle pages and its first", async () => {
  const faults: string[] = [];
  for (const width of [360, 375, IPHONE.width]) {
    const page = await open(stateUrl("leagues", "overall"), { width, height: IPHONE.height });
    for (const shown of [9, 4, 1]) {
      // The pager drawn as on page `shown` of a long table, from the keys it draws on the page it opened on.
      const boxes = await page.locator(".leagues__pager").evaluate((pager, keys) => {
        const [number, gap] = [pager.querySelector("button.leagues__page"), pager.querySelector(".leagues__page--gap")];
        const findMe = pager.lastElementChild;
        if (!number || !gap || !findMe) throw new Error("the pager has no page key, gap or Find me");
        pager.replaceChildren(
          ...keys.map((key) => {
            const drawn = (key === "gap" ? gap : number).cloneNode(true) as Element;
            if (key !== "gap") drawn.textContent = String(key);
            return drawn;
          }),
          findMe,
        );
        return [...pager.children].map((key) => ({ name: key.textContent, ...key.getBoundingClientRect().toJSON() }) as DOMRect & { name: string });
      }, pageKeys(LONG_TABLE, shown));
      for (const box of boxes) {
        const at = `${box.name} on page ${shown} at ${width}`;
        if (box.left < 0 || box.right > width) faults.push(`${at}: off the page`);
        if (Math.min(box.width, box.height) < measure.targetPhone) faults.push(`${at}: ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
    }
    await page.close();
  }
  expect(faults).toEqual([]);
}, 60_000);

test("AC-919: on a phone Standings and a manager's History and Transfers fit, with no table to scroll sideways and no column over another", async () => {
  const faults: string[] = [];
  for (const [page, state] of [["lck-hub", "standings"], ["profile", "history"], ["profile", "transfers"]] as const) {
    for (const width of [320, IPHONE.width]) {
      const shown = await open(stateUrl(page, state), { width, height: IPHONE.height });
      const wide = await shown.locator(".table").evaluateAll((tables) =>
        tables.flatMap((table) => {
          const box = table.parentElement!;
          const over = [...table.querySelectorAll("td")].filter((cell) => cell.scrollWidth > cell.clientWidth + 1).map((cell) => cell.textContent);
          return box.scrollWidth > box.clientWidth ? [`${box.scrollWidth} in ${box.clientWidth}`, ...over] : over;
        }),
      );
      faults.push(...wide.map((fault) => `${state} at ${width}: ${fault}`));
      await shown.close();
    }
  }
  expect(faults).toEqual([]);
}, 60_000);

test("AC-991: Live fits 320 and 390 in each state, no name under a figure and no series' code under the countdown", async () => {
  for (const state of DEV_STATES.filter((s) => s.page === "live")) {
    for (const width of PHONES) {
      const page = await open(state.url, { width, height: 844 });
      expect(await page.locator(".live__row").count(), `${state.url} at ${width}`).toBe(7);
      expect(await pageWidth(page), `${state.url} at ${width}`).toBe(width);
      const over = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const names = [...document.querySelectorAll(".live__row")].filter((row) => box(row.querySelector(".player-name")!).right > box(row.querySelector(".live__pts")!).left);
        const count = document.querySelector(".live__count");
        const sides = count ? [...document.querySelectorAll(".live__next-side")].filter((side) => box(side).left < box(count).right && box(side).right > box(count).left) : [];
        return [...names, ...sides].map((e) => e.textContent);
      });
      expect(over, `${state.url} at ${width}`).toEqual([]);
      await page.close();
    }
  }
}, 60_000);

test("every page's top bar fits 320 and 200% zoom", async () => {
  const wide: string[] = [];
  for (const viewport of [{ width: 320, height: 640 }, ZOOMED]) {
    const page = await app.browser.newPage({ viewport });
    for (const state of PAGES) {
      await page.goto(app.base + state.url, { waitUntil: "networkidle" });
      await pageDrawn(page, 30_000);
      const bar = await page.locator(".top-bar").evaluate((e) => e.scrollWidth);
      if (bar > viewport.width) wide.push(`${state.page}/${state.state} at ${viewport.width}: ${bar}`);
    }
    await page.close();
  }
  expect(wide).toEqual([]);
}, 240_000);

/** The LCK's own stages, one more than the approved picture's three. */
const LCK_STAGES = ["Rounds 1-2", "Road to MSI", "Legend and Rise", "Playoffs"];

test("Schedule's tabs and the LCK's four stages stand clear of each other at every width, whichever stage is chosen", async () => {
  const hub = DEV_STATES.find((s) => s.page === "lck-hub" && s.state === "hub");
  if (!hub) throw new Error("Schedule has no approved state");
  const page = await open(hub.url, { width: 1440, height: 900 });
  await page.evaluate((names) => {
    const strip = document.querySelector(".lck-hub__stages .view-toggle");
    const key = strip?.querySelector(".view-toggle__key:not(.view-toggle__key--on)");
    if (!strip || !key) throw new Error("Schedule has no stage strip");
    strip.replaceChildren(
      ...names.map((name) => {
        const stage = key.cloneNode() as Element;
        stage.textContent = name;
        return stage;
      }),
    );
  }, LCK_STAGES);
  const faults: string[] = [];
  for (const width of [measure.narrow, measure.narrow + 1, 1240, 1241, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const chosen of LCK_STAGES.keys()) {
      const at = await page.evaluate((on) => {
        document.querySelectorAll(".lck-hub__stages .view-toggle__key").forEach((k, i) => k.classList.toggle("view-toggle__key--on", i === on));
        const box = (selector: string) => {
          const all = [...document.querySelectorAll(selector)].map((e) => e.getBoundingClientRect());
          return { left: Math.min(...all.map((b) => b.left)), right: Math.max(...all.map((b) => b.right)), top: Math.min(...all.map((b) => b.top)), bottom: Math.max(...all.map((b) => b.bottom)) };
        };
        const [tabs, stages, main] = [box(".lck-hub__tabs .tabs__tab"), box(".lck-hub__stages .view-toggle__key"), box(".lck-hub__main")];
        return { clear: stages.left > tabs.right || stages.top >= tabs.bottom, inside: stages.right <= main.right + 1 };
      }, chosen);
      if (!at.clear) faults.push(`${LCK_STAGES[chosen]} at ${width}: a stage over a tab`);
      if (!at.inside) faults.push(`${LCK_STAGES[chosen]} at ${width}: the stages past the page's column`);
    }
  }
  expect(faults).toEqual([]);
  await page.close();
}, 60_000);

test("Schedule with your starters marked, and Series and Stats in each state, never scroll sideways from a desk to a phone", async () => {
  const pages = [`${PATHS.hub}?tab=Fixtures`, `${PATHS.hub}?tab=Teams`, "/series/w3-sat-1", "/series/w3-sat-2", "/series/w4-wed-1", PATHS.stats];
  for (const width of [1440, 1100, 390]) {
    for (const path of pages) {
      const page = await open(path, { width, height: 900 });
      if (path === pages[0]) {
        await page.getByRole("button", { name: "Next week", exact: true }).click();
        await page.locator(".series-mirror__time--lit").first().waitFor();
      }
      expect(await pageWidth(page), `${path} at ${width}`).toBe(width);
      await page.close();
    }
  }
}, 180_000);

test("on a phone, Back shuts Transfers' list over the page; Back again leaves for the page before", async () => {
  const page = await open(PATHS.pickTeam, IPHONE);
  await page.locator(`a[href$="${PATHS.transfers}"]`).first().evaluate((link: HTMLAnchorElement) => link.click());
  const list = page.locator(".side-over--open");
  await page.locator(".transfers__band-key").first().click();
  await list.waitFor();
  await page.evaluate(() => history.back());
  await list.waitFor({ state: "detached" });
  expect(page.url()).toContain(PATHS.transfers);
  await page.evaluate(() => history.back());
  await page.waitForURL((url) => url.pathname.endsWith(PATHS.pickTeam));
  await page.close();
}, 60_000);

test("AC-995: Price changes fits every window from a desk to 320, and under the desk's Other falls tab shows the falls", async () => {
  const page = await open(PATHS.priceChanges, { width: 1440, height: 900 });
  for (const width of [1240, 720, 601, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await redrawn(page);
    for (const name of ["Other rises", "Other falls"]) {
      const tab = page.getByRole("tab", { name });
      await tab.click();
      expect((await tab.boundingBox())!.height, `${name} at ${width}`).toBeGreaterThanOrEqual(measure.targetPhone);
      expect(await pageWidth(page), `${name} at ${width}`).toBe(width);
    }
    expect(await page.getByRole("tabpanel").textContent(), `the falls at ${width}`).toContain("Gumayusi");
  }
  await page.close();
}, 60_000);

test("AC-1001: Settings fits every window from a desk to 320: both padlocks on the head, and a name of 20 capitals shown whole", async () => {
  const page = await open(PATHS.settings, { width: 1440, height: 900 });
  const name = page.getByRole("textbox").first();
  await name.fill("GANK CITY KOREA SEOU");
  const rights = (selector: string) => page.locator(selector).evaluateAll((all) => all.map((e) => e.getBoundingClientRect().right));
  for (const width of [1440, 1000, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await redrawn(page);
    expect(await pageWidth(page), `at ${width}`).toBe(width);
    const padlocks = await rights(".settings__padlock");
    expect(padlocks, `at ${width}`).toHaveLength(2);
    const [head] = await rights(".settings__team");
    expect(Math.max(...padlocks), `the padlocks at ${width}`).toBeLessThanOrEqual(head!);
    expect(await name.evaluate((box) => box.scrollWidth - box.clientWidth), `the name at ${width}`).toBeLessThanOrEqual(0);
  }
  await page.close();
}, 60_000);
