// @vitest-environment node
// The home page at bare flol.gg (spec/16, One account, two regions; approved/home-page/), on a site that opens both regions.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SignIn } from "../../parts";

beforeEach(() => void vi.resetModules());
afterEach(() => void vi.unstubAllGlobals());

/** The app as a browser loads it at `path`, on a site that opens these regions. */
async function siteAt(path: string, regions = "lck,lec") {
  vi.stubGlobal("location", { pathname: path, origin: "https://flol.gg" });
  vi.stubGlobal("__FLOL_REGIONS__", regions);
  vi.stubGlobal("__FLOL_YEAR__", "");
  const [render, chooser, parts, router] = await Promise.all([import("../../testing/render"), import("."), import("../../parts"), import("../../app/router")]);
  await router.ChooserScreen.preload?.();
  return { ...render, ...chooser, ...parts };
}

/** One league's part of the page by its class, up to its end. */
const part = (out: string, name: string, className: string) => out.match(new RegExp(`<section class="${className}[^"]*" aria-label="${name}[^"]*".*?</section>`))?.[0] ?? "";
const side = (out: string, name: string) => part(out, name, "chooser__side");
const half = (out: string, name: string) => part(out, name, "chooser__half");

test("a new visitor sees what Flol is, then each league's deadline, its key and last week's top scorers", async () => {
  const site = await siteAt("/");
  const out = await site.htmlAt("/");
  const shown = site.plain(out);
  expect(out).toContain('data-screen="chooser"');
  expect(out).not.toContain('class="top-bar"');
  expect(out.match(/<h1/g)).toHaveLength(1);
  site.expectInOrder(shown, ["Fantasy LoL Esports", "The free League of Legends fantasy game.", "No sign-up to start.", "Pick your LCK squad ›", "Pick your LEC squad ›"]);
  // No hangul anywhere on the page (spec/13, Hangul; Craig, 23 Dec 2026).
  expect(shown).not.toMatch(/\p{Script=Hangul}/u);
  const lck = side(out, "LCK");
  const lec = side(out, "LEC");
  site.expectInOrder(site.plain(lck), ["LCK", "Korea", "Deadline Wed 3 Feb 7:45am", "Week 3 top scorers", "Kiin", "19", "Faker", "22"]);
  site.expectInOrder(site.plain(lec), ["LEC", "Europe", "Deadline Fri 5 Feb 4:45pm", "Week 3 top scorers", "Caps", "23"]);
  expect(lck.match(/class="chooser__slat"/g)).toHaveLength(5);
  // The key goes straight to the region's pick-a-team page.
  expect(lck).toContain('href="/lck/create-team"');
  expect(lec).toContain('href="/lec/create-team"');
  // Each side in its own league's colours.
  expect(lck).toContain("--band:#4338A8");
  expect(lec).toContain("--band:#0B1238");
});

test("under it, three steps with the example week, then each league's series and its key again", async () => {
  const site = await siteAt("/");
  const out = await site.htmlAt("/");
  site.expectInOrder(site.plain(out), ["How it works", "Pick nine", "Budget ₩100.0m.", "Score points", "Captain scores ×1.5.", "Private leagues", "Create one or join with a code.", "Full rules ›"]);
  expect(out).toContain('href="/lck/help#rules"');
  const lck = half(out, "LCK");
  site.expectInOrder(site.plain(lck), ["LCK", "Week 4", "Best of 3", "T1", "Wed 3 Feb", "10:30am", "KT", "All LCK series ›", "Pick your LCK squad ›"]);
  expect(lck.match(/class="chooser__series"/g)).toHaveLength(3);
  expect(half(out, "LEC")).toContain('href="/lec/schedule"');
  expect(out).toContain('href="/lck/privacy"');
});

test("back with a squad started: the picks and money left, the nine places, and the one filled key finishes it", async () => {
  const site = await siteAt("/");
  const out = await site.htmlAt("/?state=back");
  site.expectInOrder(site.plain(out), ["3 picks to go", "₩19.0m left. Deadline Wed 3 Feb 7:45am"]);
  expect(site.plain(out)).not.toContain("Fantasy LoL Esports");
  const lck = side(out, "LCK");
  site.expectInOrder(site.plain(lck), ["6 of 9 picked", "Finish your LCK squad ›", "Your squad", "Zeus", "₩14.0m"]);
  expect(lck.match(/chooser__slat--empty/g)).toHaveLength(3);
  const lec = side(out, "LEC");
  expect(site.plain(lec)).toContain("Pick a squad ›");
  expect(lec).not.toContain("main-action__key");
});

test("a region by invite only opens in spring: its key goes to its Schedule, with no deadline to pick by", async () => {
  const site = await siteAt("/");
  const out = await site.htmlAt("/?state=spring");
  const lec = side(out, "LEC");
  site.expectInOrder(site.plain(lec), ["LEC", "Europe", "Opens in spring", "Schedule and stats ›"]);
  expect(site.plain(lec)).not.toContain("Deadline");
  expect(lec).toContain('href="/lec/schedule"');
  expect(out).not.toContain('href="/lec/create-team"');
  expect(site.plain(side(out, "LCK"))).toContain("Pick your LCK squad ›");
});

test("before a week has finished each strip is the ten teams, with no points made up", async () => {
  const site = await siteAt("/");
  const lck = side(await site.htmlAt("/?state=first"), "LCK");
  expect(site.plain(lck)).toContain("Teams");
  expect(lck.match(/class="chooser__slat"/g)).toHaveLength(10);
  expect(site.plain(lck)).not.toContain("pts");
});

test("with nothing read, and with no week to come, the title, the steps and both keys still show", async () => {
  const site = await siteAt("/");
  for (const state of ["loading", "over"]) {
    const out = await site.htmlAt(`/?state=${state}`);
    const shown = site.plain(out);
    site.expectInOrder(shown, ["Fantasy LoL Esports", "Pick your LCK squad ›", "Pick your LEC squad ›", "Pick nine", "Private leagues"]);
    expect(shown, state).not.toContain("Deadline");
    expect(shown.includes("No series coming up"), state).toBe(state === "over");
  }
});

test("a site that opens one region has no chooser: bare flol.gg is that region's address", async () => {
  const site = await siteAt("/", "lec");
  expect(site.routerAt("/").history.location.pathname).toBe("/lec");
  expect(await site.htmlAt("/")).not.toContain('data-screen="chooser"');
});

test("a region's address and its pages are never the chooser", async () => {
  const site = await siteAt("/lck");
  const out = await site.htmlAt("/lck");
  expect(out).not.toContain('data-screen="chooser"');
  expect(out).toContain('class="top-bar"');
});

test("a signed-in manager skips the chooser and goes on to the region they last played", async () => {
  const replace = vi.fn();
  vi.stubGlobal("window", { location: { replace } });
  const site = await siteAt("/");
  const signedIn: SignIn = { ...site.NO_SIGN_IN, signedIn: true };
  expect(await site.htmlAt("/", signedIn)).not.toContain("chooser__half");
});

test("#1242: back from a log-in here, the manager waits on Loading until the kept guest squads are dropped", async () => {
  const site = await siteAt("/");
  const out = await site.htmlAt("/", { ...site.NO_SIGN_IN, signedIn: true, backFromSignIn: true, droppingKept: true });
  expect(out).toContain('class="state-loading"');
  expect(out).not.toContain("chooser__half");
});

test("the region a manager lands on: the one they last played where they have a team, else the first with their team, else the site's first", async () => {
  const { landingRegion, keptRegion, VIEW_KEYS } = await siteAt("/");
  expect(landingRegion("lec", ["lck", "lec"])).toBe("lec");
  // A shared browser kept the LCK for another account, whose only team is in the LEC.
  expect(landingRegion("lck", ["lec"])).toBe("lec");
  expect(landingRegion("lec", [])).toBe("lec");
  expect(landingRegion(null, ["lec"])).toBe("lec");
  expect(landingRegion(null, ["lck", "lec"])).toBe("lck");
  expect(landingRegion(null, [])).toBe("lck");
  const kept = (value: string | null) => ({ getItem: (key: string) => (key === VIEW_KEYS.region ? value : null), setItem: () => {} });
  expect(keptRegion(kept("lec"))).toBe("lec");
  expect(keptRegion(kept(null))).toBeNull();
  expect(keptRegion(kept("lpl"))).toBeNull();
});
