// @vitest-environment node
// Where Transfers scrolls to, which only a real browser shows (approved/transfers/, What binds 8, 11, 13 and 24).
import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "vitest";
import { MS_PER_DAY } from "../shared/time";
import { PATHS } from "../src/paths";
import { about, BACK } from "../src/parts/words";
import { confirmThese, WORDS } from "../src/screens/transfers/words";
import { START_TIMEOUT, startApp, type RunningApp } from "./support/browser";

/** The first load waits for the dev server to bundle. */
const DRAWN = { timeout: 30_000 };

let app: RunningApp;

beforeAll(async () => {
  app = await startApp();
}, START_TIMEOUT);

afterAll(async () => {
  await app?.close();
}, START_TIMEOUT);

const PHONE = { width: 393, height: 852 };
/** So short that the squad's last row starts under the foot. */
const SHORT_DESK = { width: 1440, height: 500 };
/** Before the made-up week, whose own confirms are dated after it, whatever day this runs. */
const TODAY = "2026-12-30T12:00:00Z";

/** Past the made-up week's deadline. */
const FOUR_DAYS = 4 * MS_PER_DAY;

async function open(query = "", viewport = PHONE): Promise<Page> {
  const page = await app.browser.newPage({ viewport });
  await page.clock.install({ time: TODAY });
  await page.goto(`${app.base}${PATHS.transfers}${query}`, { waitUntil: "commit" });
  await page.getByRole("button", { name: "Sell Zeus", exact: true }).first().waitFor(DRAWN);
  return page;
}

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).first().click();
/** One swap, a player of any role. */
async function swap(page: Page, out: string, into: string) {
  await press(page, `Sell ${out}`);
  await press(page, "All roles");
  await press(page, `Buy ${into}`);
}
/** Whether a key can be seen and pressed where it stands. */
const inSight = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first().evaluate((key) => {
    const { x, y, width, height } = key.getBoundingClientRect();
    return key.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });
/** How far something ends above the foot; under it, less than 0. */
const overFoot = (page: Page, selector: string) =>
  page.evaluate((at) => document.querySelector(".save-bar")!.getBoundingClientRect().top - document.querySelector(at)!.getBoundingClientRect().bottom, selector);

test("the list opens at its top on the second sale, after a buy made far down it", async () => {
  const page = await open();
  await swap(page, "Siwoo", "Clozer");
  await press(page, "Sell Delight");
  expect(await page.locator(".side-over--open").evaluate((list) => list.scrollTop)).toBe(0);
  expect(await inSight(page, "Buy Keria")).toBe(true);
  await page.close();
}, 90_000);

test("the whole list opens at its top again, however far down it was shut", async () => {
  const page = await open();
  await press(page, `${WORDS.allPlayers} ›`);
  const list = page.locator(".side-over--open");
  await list.evaluate((at) => at.scrollTo(0, 500));
  await page.getByRole("button", { name: /^Close/ }).first().click();
  await press(page, `${WORDS.allPlayers} ›`);
  expect(await list.evaluate((at) => at.scrollTop)).toBe(0);
  await page.close();
}, 90_000);

test("on a desk the page stays put as a sale and Reset filter the list, the sold player's row clear of the foot", async () => {
  const page = await open("", SHORT_DESK);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const at = await page.evaluate(() => scrollY);
  expect(at).toBeGreaterThan(0);
  await press(page, "Sell Cuzz");
  expect(Math.abs((await page.evaluate(() => scrollY)) - at)).toBeLessThanOrEqual(1);
  expect(await overFoot(page, "#transfers-bench2")).toBeGreaterThanOrEqual(0);
  const sold = await page.evaluate(() => scrollY);
  await press(page, WORDS.reset);
  expect(Math.abs((await page.evaluate(() => scrollY)) - sold)).toBeLessThanOrEqual(1);
  await page.close();
}, 90_000);

test("the list is back on All roles once the plan clears: Reset with every place filled, or the deadline passing", async () => {
  const page = await open("", SHORT_DESK);
  const everyRole = () => page.getByRole("button", { name: "All roles", exact: true, pressed: true }).waitFor();
  await swap(page, "Siwoo", "Kingen");
  await press(page, "Mid");
  await press(page, WORDS.reset);
  await everyRole();
  await press(page, "Sell Canyon");
  await page.getByRole("button", { name: "Jungle", exact: true, pressed: true }).waitFor();
  await page.clock.fastForward(FOUR_DAYS);
  await everyRole();
  await page.close();
}, 90_000);

test("a role, or a search, picked far down the list shows its first player, not an empty page", async () => {
  const page = await open();
  await press(page, "Sell Delight");
  const list = page.locator(".side-over--open");
  const down = async () => {
    await press(page, "All roles");
    await list.evaluate((at) => at.scrollTo(0, 500));
  };
  await down();
  await press(page, "Support");
  expect(await inSight(page, "Buy Keria")).toBe(true);
  await down();
  await list.getByRole("searchbox").fill("Keria");
  expect(await inSight(page, "Buy Keria")).toBe(true);
  await page.close();
}, 90_000);

test("× on one of yours in the phone's list keeps the list open on who is leaving, his Put back in sight and focused", async () => {
  const page = await open();
  await press(page, `${WORDS.allPlayers} ›`);
  const list = page.locator(".side-over--open");
  const cross = list.getByRole("button", { name: "Sell Faker", exact: true });
  const { width, height } = (await cross.boundingBox())!;
  expect([width, height]).toEqual([44, 44]);
  await cross.click();
  const putBack = list.getByRole("button", { name: WORDS.putBack, exact: true });
  await putBack.waitFor();
  expect(await putBack.evaluate((key) => document.activeElement === key)).toBe(true);
  expect(await list.getByRole("button", { name: "Buy Chovy", exact: true }).isVisible()).toBe(true);
  expect(await list.getByRole("button", { name: /^(Sell|Buy) Faker$/ }).count()).toBe(0);
  await page.close();
}, 90_000);

test("the player just bought, and why a swap can't be undone, stand clear of the foot however tall it is", async () => {
  const page = await open();
  await swap(page, "Siwoo", "Kingen");
  expect(await overFoot(page, "#transfers-flex")).toBeGreaterThanOrEqual(0);
  await page.close();

  const three = await open();
  await swap(three, "Ruler", "Hype");
  await swap(three, "Siwoo", "Chovy");
  await swap(three, "Delight", "Lehends");
  await three.locator(".transfers__sum").click();
  await three.evaluate(() => scrollTo(0, 0));
  await press(three, `${WORDS.putBack} Ruler`);
  await three.getByText("Max 2 from GEN").first().waitFor();
  expect(await overFoot(three, "#transfers-bot")).toBeGreaterThanOrEqual(0);
  await three.close();
}, 90_000);

test("the test copy: a confirm made in the picture's week is the newest, and its Undo puts the squad back", async () => {
  const page = await open("?state=ask-limitless");
  await press(page, BACK);
  await press(page, "Review 1 transfer ›");
  await press(page, confirmThese(1));
  await page.getByText(WORDS.confirmed).first().waitFor();
  await press(page, WORDS.undo);
  await page.getByRole("button", { name: "Sell Siwoo", exact: true }).first().waitFor();
  await page.close();
}, 90_000);

test("a buff's box shuts on a press anywhere else, on Escape and on its cross, and that press sells nobody", async () => {
  const page = await open("?state=two-buffs");
  const info = page.getByRole("button", { name: about("Limitless"), exact: true });
  const box = page.locator(".buff-key__info");
  const shuts = [
    () => page.locator(".buff-key__behind").click({ position: { x: 355, y: 690 } }),
    () => page.keyboard.press("Escape"),
    () => page.locator(".buff-key__shut").click(),
  ];
  for (const shut of shuts) {
    await info.click();
    await box.waitFor();
    await shut();
    await box.waitFor({ state: "detached" });
  }
  expect(await page.getByText(WORDS.noChanges, { exact: true }).count()).toBeGreaterThan(0);
  await page.close();
}, 90_000);
