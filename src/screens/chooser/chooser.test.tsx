// @vitest-environment node
// Bare flol.gg's chooser (spec/16, One account, two regions; approved/regions/, 1440.png), on a site that opens both regions.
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

/** Each half's markup, by its region's name. */
const half = (out: string, name: string) => out.match(new RegExp(`<section class="chooser__half[^"]*" aria-label="${name}".*?</section></section>`))?.[0] ?? "";

test("a visitor at bare flol.gg sees the two regions side by side: badge, week and deadline, one key, ten teams and the week's series", async () => {
  const site = await siteAt("/");
  const out = await site.htmlAt("/");
  expect(out).toContain('data-screen="chooser"');
  expect(out).not.toContain('class="top-bar"');
  site.expectInOrder(out, ['aria-label="LCK"', 'aria-label="LEC"']);
  const lck = half(out, "LCK");
  const lec = half(out, "LEC");
  expect(lck).toContain('<svg class="chooser__badge"');
  expect(lck).toContain('<p class="chooser__line">Korea</p>');
  // No hangul anywhere on the page (spec/13, Hangul; Craig, 23 Dec 2026).
  expect(out).not.toMatch(/\p{Script=Hangul}/u);
  expect(site.plain(lck)).toContain("Split 1 · Week 4 Deadline Wed 20 Jan 7:45am 9h 45m");
  expect(lck).toContain('<a class="main-action__key main-action__key--link chooser__key" href="/lck">Pick an LCK team</a>');
  expect(lec).toContain('href="/lec">Pick an LEC team</a>');
  expect(site.plain(lec)).toContain("Europe");
  // Each half in its own league's colours: the LCK's violet band, the LEC's navy one.
  expect(lck).toContain("--band:#4338A8");
  expect(lec).toContain("--band:#0B1238");
  expect(lck.match(/class="chooser__team"/g)).toHaveLength(10);
  expect(lec.match(/class="chooser__team"/g)).toHaveLength(10);
  expect(lec).toContain('alt="G2 crest"');
  expect(site.plain(lck)).toContain("Wed 20 Jan 8:00amHLEvDKBest of 3");
  expect(out).not.toContain("Bo3");
  expect(lck).toContain('<a href="/lck/schedule">All series ›</a>');
  expect(lec).toContain('<a href="/lec/schedule">All series ›</a>');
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
