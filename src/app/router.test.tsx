// @vitest-environment node
import { createMemoryHistory, isRedirect } from "@tanstack/react-router";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { canonicalPath, pageTitle, PATHS, pathTo, PRODUCT, SCREEN_NAME, type Go, type ScreenKey } from "../paths";
import { PAGE_FAILED, RIOT_NOTICE } from "../parts";
import { WORDS as PART_WORDS } from "../parts/words";
import { WORDS as NOT_FOUND_WORDS } from "../screens/not-found/words";
import { html, htmlAt, noop, plain } from "../testing/render";
import { makeRouter, toOneAddress } from "./router";

// Each route, with its params, and the screen folder it renders. A screen's own content is
// tested in its folder, so building a screen never touches this file.
const ROUTES: Record<ScreenKey, [Go, string]> = {
  home: [{ to: PATHS.home }, "home"],
  pickTeam: [{ to: PATHS.pickTeam }, "pick-team"],
  createTeam: [{ to: PATHS.createTeam }, "pick-team-signed-out"],
  transfers: [{ to: PATHS.transfers }, "transfers"],
  points: [{ to: PATHS.points }, "points"],
  pointsWeek: [{ to: PATHS.pointsWeek, params: { week: "2" } }, "points"],
  leagues: [{ to: PATHS.leagues }, "leagues"],
  league: [{ to: PATHS.league, params: { leagueId: "pub-league" } }, "leagues"],
  leagueJoin: [{ to: PATHS.leagueJoin, params: { code: "GANK-4TQ1" } }, "leagues"],
  stats: [{ to: PATHS.stats }, "stats"],
  live: [{ to: PATHS.live }, "live"],
  series: [{ to: PATHS.series, params: { seriesId: "w3-sat-2" } }, "series"],
  compare: [{ to: PATHS.compare, params: { playerId: "faker" } }, "compare"],
  perfectGame: [{ to: PATHS.perfectGame }, "perfect-game"],
  perfectGameWeek: [{ to: PATHS.perfectGameWeek, params: { week: "2" } }, "perfect-game"],
  priceChanges: [{ to: PATHS.priceChanges }, "price-changes"],
  priceChangesWeek: [{ to: PATHS.priceChangesWeek, params: { week: "3" } }, "price-changes"],
  settings: [{ to: PATHS.settings }, "settings"],
  hub: [{ to: PATHS.hub }, "lck-hub"],
  playerCard: [{ to: PATHS.playerCard, params: { playerId: "faker" } }, "player-card"],
  coachCard: [{ to: PATHS.coachCard, params: { coachId: "kkoma" } }, "coach-card"],
  profile: [{ to: PATHS.profile, params: { managerId: "minji" } }, "profile"],
  following: [{ to: PATHS.following }, "following"],
  privacy: [{ to: PATHS.privacy }, "legal"],
  terms: [{ to: PATHS.terms }, "legal"],
  help: [{ to: PATHS.help }, "help"],
  admin: [{ to: PATHS.admin }, "admin"],
};

test.each(Object.keys(PATHS) as ScreenKey[])("the %s route renders its screen with the top bar", async (key) => {
  const [go, folder] = ROUTES[key];
  const out = await htmlAt(pathTo(go));
  expect(out).toContain('class="top-bar"');
  expect(out).toContain(`data-screen="${folder}"`);
  expect(out).toContain("--ink:");
});

test.each(Object.keys(PATHS) as ScreenKey[])("the %s route has its own title, a skip link before the top bar, and the live region", async (key) => {
  const [go] = ROUTES[key];
  const out = await htmlAt(pathTo(go));
  expect(out).toContain(`<title>${SCREEN_NAME[key]} · ${PRODUCT}</title>`);
  expect(out.indexOf('href="#main">Skip to content</a>')).toBeLessThan(out.indexOf('class="top-bar"'));
  expect(out).toContain('<main id="main"');
  expect(out.match(/aria-live="polite"/g)).toHaveLength(1);
});

test("a page's title names it: Pick Team · Flol; any other route is Flol", () => {
  expect(pageTitle(PATHS.pickTeam)).toBe("Pick Team · Flol");
  expect(pageTitle(PATHS.playerCard)).toBe("Player · Flol");
  expect(pageTitle("/dev/states")).toBe("Flol");
  expect(pageTitle(undefined)).toBe("Flol");
});

test("a path takes its params, escaped", () => {
  expect(pathTo({ to: PATHS.series, params: { seriesId: "w3 sat" } })).toBe("/series/w3%20sat");
  expect(pathTo({ to: PATHS.stats })).toBe("/stats");
  expect(pathTo({ to: PATHS.help, hash: "prices" })).toBe("/help#prices");
});

test.each(["/nope", "/player", "/pick-team/extra"])("a wrong address, %s, keeps the frame: the top bar, Riot's notice and a way Home (spec/13, Shirts and crests: the notice is on every page)", async (path) => {
  const out = await htmlAt(path);
  expect(out).toContain('class="top-bar"');
  expect(out).toContain('data-screen="not-found"');
  expect(plain(out)).toContain(RIOT_NOTICE);
  expect(out).toMatch(new RegExp(`<a [^>]*href="${PATHS.home}"[^>]*>${NOT_FOUND_WORDS.home}`));
  expect(out.match(/<title>/g)).toHaveLength(1);
  expect(out).toContain(`<title>${NOT_FOUND_WORDS.title} · ${PRODUCT}</title>`);
});

// Pins what main already does: once the request reaches Flol, a badly escaped address is a wrong address,
// not a white page (UI-805, LG-810). Staging's host (Vercel) refuses these before the app loads: 400 on HTTP/1.1.
test.each(["/series/%E0%A4%A", "/player/%", "/leagues/join/%ZZ", "/leagues/join/%E0%A4%A"])("a badly escaped address, %s, is No such page in the frame (UI-805, LG-810)", async (path) => {
  const out = await htmlAt(path);
  expect(out).toContain('data-screen="not-found"');
  expect(out).toContain(`<title>${NOT_FOUND_WORDS.title} · ${PRODUCT}</title>`);
});

test("a real page whose address is escaped (`/series/w3%20sat`) is still that page, by its title", async () => {
  expect(await htmlAt(pathTo({ to: PATHS.series, params: { seriesId: "w3 sat" } }))).toContain(`<title>${SCREEN_NAME.series} · ${PRODUCT}</title>`);
});

/** Where opening an address goes: the redirect's address, or undefined where it stays. */
function goesTo(pathname: string, searchStr = "", hash = "") {
  try {
    toOneAddress({ location: { pathname, searchStr, hash } });
    return undefined;
  } catch (thrown) {
    if (!isRedirect(thrown)) throw thrown;
    expect(thrown.options.replace).toBe(true);
    return thrown.options.href;
  }
}

// spec/12, The pages (Craig, 9 Dec 2026): one address per page (SC-814, UI-042, UI-804).
test.each([
  ["/Points/02/", "/points/2"],
  ["/perfect-game/003", "/perfect-game/3"],
  ["/STATS", "/stats"],
  ["/stats/", "/stats"],
  ["//pick-team", "/pick-team"],
  ["/Pick-Team/", "/pick-team"],
  ["/LCK", PATHS.hub],
  ["/Leagues/Join/GANK-4TQ1", "/leagues/join/GANK-4TQ1"],
  ["/Manager/AbC123", "/manager/AbC123"],
])("a typed address, %s, goes to the page's one, %s", (typed, one) => {
  expect(canonicalPath(typed)).toBe(one);
});

test("a page's own address and one that is no page's stay as they are", () => {
  for (const key of Object.keys(ROUTES) as ScreenKey[]) {
    const path = pathTo(ROUTES[key][0]);
    expect(canonicalPath(path)).toBe(path);
  }
  expect(canonicalPath("/nope/")).toBe("/nope/");
  expect(canonicalPath("/points/two")).toBe("/points/two");
});

test("opening a typed address goes to the page's one in its place, its query and hash kept; the page's own stays", () => {
  expect(goesTo("/Points/02")).toBe("/points/2");
  expect(goesTo("/Help", "", "prices")).toBe("/help#prices");
  expect(goesTo("/Pick-Team", "?swap=faker")).toBe("/pick-team?swap=faker");
  expect(goesTo("/points/2")).toBeUndefined();
  expect(goesTo("/nope")).toBeUndefined();
});

// The router compares addresses without their last slash, so its own redirect from `/stats/` never ends: the address is
// put right before the router loads (tests/browser.test.ts opens one in a browser).
test("the router starts on the page's one address, its query and hash kept; any other address as it was", () => {
  const startsAt = (typed: string) => makeRouter(createMemoryHistory({ initialEntries: [typed] })).history.location.href;
  expect(startsAt("/stats/")).toBe("/stats");
  expect(startsAt("/stats/?role=mid#x")).toBe("/stats?role=mid#x");
  expect(startsAt("/Points/02/")).toBe("/points/2");
  expect(startsAt("/points/2?a=1")).toBe("/points/2?a=1");
  expect(startsAt("/nope/")).toBe("/nope/");
});

// plate.md, States: an error is a title, one line and Try again ›. The page's own boundary, then the root's, which draws the theme too.
test("a page that fails keeps the top bar, says so as its h1 and offers Try again", () => {
  const router = makeRouter(createMemoryHistory({ initialEntries: ["/stats"] }));
  const failed = { error: new Error("Failed to fetch dynamically imported module"), reset: noop };
  const Page = router.options.defaultErrorComponent;
  const Root = router.routesById.__root__.options.errorComponent;
  if (!Page || !Root) throw new Error("The router draws its own bare error");
  for (const out of [html(<Page {...failed} />), html(<Root {...failed} />)]) {
    expect(out).toContain('class="top-bar"');
    expect(out).toMatch(new RegExp(`<h1[^>]*>${PAGE_FAILED.title.replace("'", "&#x27;")}</h1>`));
    expect(plain(out)).toContain(PAGE_FAILED.line + PART_WORDS.tryAgain);
    expect(plain(out)).not.toContain(failed.error.message);
  }
  expect(html(<Root {...failed} />)).toContain("--ink:");
});

// Focus lands on a page's h1 (pageFocus.ts), so a page that is only an Empty has one too (UI-027).
test.each(["/nope", "/points/99", "/perfect-game/0", "/price-changes/1", "/series/abc", "/manager/abc"])("%s, a page with nothing to show, has one h1: what it says", async (path) => {
  const out = await htmlAt(path);
  expect(out.match(/<h1/g)).toHaveLength(1);
  expect(out).toMatch(/<h1 class="state__title">No /);
});

// spec/12, The pages (Craig, 9 Dec 2026): no other site shows Flol in a frame.
test("the host refuses framing on every address", () => {
  const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
  const all = vercel.headers.find((h) => h.source === "/(.*)")?.headers ?? [];
  expect(all).toContainEqual({ key: "X-Frame-Options", value: "DENY" });
  expect(all).toContainEqual({ key: "Content-Security-Policy", value: "frame-ancestors 'none'" });
});

// UI-818 (fixes and upkeep, 10 Dec 2026): each screen is its own script, so the first page draws without
// every other screen's. Only Page not found, drawn on any address, comes in the app's own script.
test("the router fetches each screen when its route opens, all but Page not found", () => {
  const router = readFileSync("src/app/router.tsx", "utf8");
  const fixed = [...router.matchAll(/^import .* from "\.\.\/screens\/([^"]+)";$/gm)].map((m) => m[1]);
  expect(fixed).toEqual(["not-found"]);
  const fetched = new Set([...router.matchAll(/import\("\.\.\/screens\/([^"]+)"\)/g)].map((m) => m[1]));
  expect([...fetched].sort()).toEqual([...new Set(Object.values(ROUTES).map(([, folder]) => folder))].sort());
});

// SM-006 (fixes and upkeep, 10 Dec 2026): an old tab asking for a script a deploy removed gets a 404, not
// the page as text/html. Every other address opens the app, which draws its own Page not found.
test("every address but a missing /assets/ file opens the app", () => {
  const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as { rewrites: { source: string; destination: string }[] };
  const [toApp, ...others] = vercel.rewrites;
  expect(others).toEqual([]);
  expect(toApp?.destination).toBe("/index.html");
  const opensApp = (path: string) => new RegExp(`^${toApp?.source}$`).test(path);
  for (const path of ["/", "/pick-team", "/points/2", "/nope", "/assets-and-more"]) expect(opensApp(path), path).toBe(true);
  for (const path of ["/assets/nope.js", "/assets/index-old.css"]) expect(opensApp(path), path).toBe(false);
});
