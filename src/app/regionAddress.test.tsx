// @vitest-environment node
// Each region at its own address (spec/16, One account, two regions; #738), and what a site opens (#815).
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { regionAt, siteFrom } from "../../shared/region";
import { ROUTES } from "../testing/routes";

const BOTH = siteFrom("lck,lec", "");
/** A test that loads and draws every page: about 1.5 s alone, past vitest's 5 s on a loaded CI runner (#1369). */
const EVERY_PAGE_MS = 30_000;

beforeEach(() => void vi.resetModules());
afterEach(() => void vi.unstubAllGlobals());

/** The app as a browser loads it at `path`, on a site with these settings. */
async function siteAt(path: string, regions = "", year = "") {
  vi.stubGlobal("location", { pathname: path, origin: "https://flol.gg" });
  vi.stubGlobal("__FLOL_REGIONS__", regions);
  vi.stubGlobal("__FLOL_YEAR__", year);
  const [render, region, paths, leagues, guest] = await Promise.all([
    import("../testing/render"),
    import("../../shared/region"),
    import("../paths"),
    import("../screens/leagues/server"),
    import("../screens/pick-team-signed-out/guestSquad"),
  ]);
  return { ...render, ...region, ...paths, ...leagues, ...guest, startsAt: (typed: string) => render.routerAt(typed).history.location.href };
}

describe("a site's settings", () => {
  test("none set opens the LCK's 2027", () => {
    expect(siteFrom(undefined, undefined)).toEqual({ regions: ["lck"], years: { lck: 2027 } });
    expect(siteFrom("", "")).toEqual({ regions: ["lck"], years: { lck: 2027 } });
  });

  test("they open the LEC alone, both regions, or the simulated 2026", () => {
    expect(siteFrom("lec", "")).toEqual({ regions: ["lec"], years: { lec: 2027 } });
    expect(BOTH.regions).toEqual(["lck", "lec"]);
    expect(siteFrom("lck", "2026")).toEqual({ regions: ["lck"], years: { lck: 2026 } });
  });

  test("a region may name its own year; one that names none plays the site's", () => {
    expect(siteFrom("lck:2026, lec:2027", "")).toEqual({ regions: ["lck", "lec"], years: { lck: 2026, lec: 2027 } });
    expect(siteFrom("lck,lec:2027", "2026")).toEqual({ regions: ["lck", "lec"], years: { lck: 2026, lec: 2027 } });
  });

  test("a region or a season with no data stops the build", () => {
    expect(() => siteFrom("lck:2026,lec:2026", "")).toThrow("There is no LEC season for 2026");
    expect(() => siteFrom("lck:", "")).toThrow("There is no LCK season for 0");
    expect(() => siteFrom("lpl", "")).toThrow('FLOL_REGIONS names no region "lpl"');
    expect(() => siteFrom("lck,lec", "2026")).toThrow("There is no LEC season for 2026");
  });
});

test("an address opens the region it names, else the site's first; one the site doesn't open is closed", () => {
  expect(regionAt("/lec/points", BOTH)).toEqual({ region: "lec" });
  expect(regionAt("/LEC", BOTH)).toEqual({ region: "lec" });
  expect(regionAt("/", BOTH)).toEqual({ region: "lck" });
  expect(regionAt("/points", siteFrom("lec", ""))).toEqual({ region: "lec" });
  expect(regionAt("/lck/points", siteFrom("lec", ""))).toEqual({ region: "lec", closed: "lck" });
});

test("staging's two regions each show their own year, the LCK its simulated one", async () => {
  const YEARS = "lck:2026,lec:2027";
  const lec = await siteAt("/lec", YEARS);
  expect(lec.REGION_SEASON).toEqual({ competition: "LEC", year: 2027 });
  expect(lec.SITE_REGIONS.map(({ season }) => season)).toEqual([{ competition: "LCK", year: 2026 }, { competition: "LEC", year: 2027 }]);
  vi.resetModules();
  expect((await siteAt("/lck", YEARS)).REGION_SEASON).toEqual({ competition: "LCK", year: 2026 });
});

test("in the LEC every link, money, season and server call is the LEC's, in its colours", async () => {
  const site = await siteAt("/lec", "lck,lec");
  expect(site.REGION_SEASON).toEqual({ competition: "LEC", year: 2027 });
  const home = await site.htmlAt("/lec");
  expect(home).toContain('data-screen="home"');
  expect(home).toContain("--band:#0B1238;");
  // A link is an `<a>`: a shirt's drawing carries an address too, and is none.
  const links = [...home.matchAll(/<a [^>]*href="(\/[^"]*)"/g)].map(([, href]) => href);
  expect(links).toContain("/lec");
  expect(links).toContain("/lec/pick-team");
  // The one link out of the LEC is the top bar's switcher, to the other region.
  expect(links.filter((href) => !/^\/lec(\/|$)/.test(href ?? ""))).toEqual(["/lck"]);
  const transfers = await site.htmlAt("/lec/transfers");
  expect(transfers).toContain("€");
  expect(transfers).not.toContain("₩");
});

test("a site that opens both regions draws the top bar's switcher, the region you are in marked; one region draws none", async () => {
  const switcher = (html: string) => html.match(/<div class="top-bar__regions" role="group" aria-label="Region">(.*?)<\/div>/)?.[1] ?? "";
  const links = (html: string) => [...switcher(html).matchAll(/<a href="([^"]*)" class="([^"]*)"( aria-current="true")?>.*?<\/svg>([^<]*)<\/a>/g)].map(([, href, classes, here, name]) => [href, name, classes, Boolean(here)]);
  const site = await siteAt("/lec", "lck,lec");
  const lec = await site.htmlAt("/lec");
  expect(links(lec)).toEqual([
    ["/lck", "LCK", "top-bar__region", false],
    ["/lec", "LEC", "top-bar__region top-bar__region--on", true],
  ]);
  // Each region's time left under its name, the one in its last day with the warning's triangle (Craig, 1 Jan 2027).
  const { RegionDeadlinesProvider, TopBar } = await import("../parts");
  const due = { of: { lck: [Date.UTC(2027, 0, 20, 7, 45)], lec: [Date.UTC(2027, 0, 16, 17, 30)] }, now: () => Date.UTC(2027, 0, 16, 12, 10) };
  const timed = site.html(<RegionDeadlinesProvider value={due}><TopBar account={null} /></RegionDeadlinesProvider>);
  expect(site.plain(switcher(timed))).toBe("LCK3d 19h to the deadlineLEC5h 20m to the deadline");
  expect(switcher(timed).match(/top-bar__due--soon/g)).toHaveLength(1);
  vi.resetModules();
  const alone = await (await siteAt("/", "lec")).htmlAt("/");
  expect(alone).toContain('class="top-bar"');
  expect(switcher(alone)).toBe("");
});

test("the head figure's backdrop is the region's own: the LCK's two brush strokes, the LEC's slanted bands (plate.md, The look)", async () => {
  const backdrop = (html: string) => html.match(/<svg class="[^"]*backdrop[^"]*"[^>]*>.*?<\/svg>/)?.[0] ?? "";
  const lck = backdrop(await (await siteAt("/lck", "lck,lec")).htmlAt("/lck/points"));
  expect(lck.match(/<mask /g)).toHaveLength(2);
  expect(lck).not.toContain("<clipPath");
  vi.resetModules();
  const lec = backdrop(await (await siteAt("/lec", "lck,lec")).htmlAt("/lec/points"));
  expect(lec).toContain("skewX(-20)");
  expect(lec).not.toContain("<mask");
  expect(lec.match(/<rect /g)?.length).toBeGreaterThan(20);
});

/** What Help said of knockout transfers before they became ordinary (#749). */
const KNOCKOUTS_UNLIMITED = /(knockout|playoffs)[^.]{0,60}unlimited/i;

/** Every page of Help at a region's address, the guide's one by one and then Rules, as one text. */
async function wholeHelp(site: Awaited<ReturnType<typeof siteAt>>, base: string) {
  const { GUIDE } = await import("../screens/help/guide/words");
  const pages = await Promise.all([...GUIDE.map((page) => `${base}/help#${page.id}`), `${base}/help#${site.RULES_HASH}`].map((path) => site.htmlAt(path)));
  for (const out of pages) expect(out).toContain('data-screen="help"');
  return site.plain(pages.join("\n"));
}

test("the LEC's Help tells its own week, splits, money and leagues; neither region's says knockout transfers are unlimited (spec/16, Weeks and Leagues in the LEC; spec/10, Knockouts)", async () => {
  const lec = await wholeHelp(await siteAt("/lec/help", "lck,lec"), "/lec");
  for (const lck of ["₩", "Korea time", "Split 1", "Split 2", "MSI", "Legend", "Rise", "Faker", "Chovy", "T1", "Wednesday"]) {
    expect(lec.match(new RegExp(`.{0,40}\\b${lck}\\b(?! of Legends).{0,20}`))?.[0], lck).toBeUndefined();
  }
  expect(lec).toContain("G2 Caps, bought at €18.0mPrice nowYou get€0.3m€18.3m€18.1m€0.3m€17.7m€17.7m");
  expect(lec).toContain("Say a huge number of people bought Caps in Week 2");
  expect(lec).toContain("Say you captain Caliste");
  expect(lec).toContain("Normal weeksThe playoffsBudget€100m€110mFrom one team23Free transfers1 a weekThe same");
  expect(lec).toContain("Play Remake on Transfers. Once you confirm it, it can't be cancelled.");
  expect(lec).not.toContain("Play them on Pick Team");
  expect(lec).not.toMatch(KNOCKOUTS_UNLIMITED);
});

test("the LCK's Help names its knockouts and Legend and Rise from its season, and says its knockout transfers are ordinary (spec/10, Knockouts)", async () => {
  const lck = await wholeHelp(await siteAt("/lck/help", "lck", "2026"), "/lck");
  expect(lck).toMatch(/Normal weeksRoad to MSI and the playoffsBudget₩100m₩\d+mFrom one team23Free transfers1 a weekThe same/);
  expect(lck).toContain("In Split 2, Overall is cut in two: the top half from Split 1 go into Legend");
  expect(lck).not.toMatch(KNOCKOUTS_UNLIMITED);
});

test("Help's buffs are its season's own: three on the simulated 2026, with Limitless in its count, table, rule and glossary, and two on 2027 (spec/06; #1083)", async () => {
  const lck = await wholeHelp(await siteAt("/lck/help", "lck", "2026"), "/lck");
  expect(lck).toContain("Buffs3one-offs you play");
  expect(lck).toContain("LimitlessNo budget or team cap for one weekFPL's Free Hit");
  expect(lck).toContain("A one-off you play in a week: Double Captain, Remake or Limitless.");
  // The guide's step says when it can't be cancelled; Rules shows where it is played, what comes back and what it leaves.
  expect(lck).toContain("Play Limitless on Transfers. Once you confirm it, it can't be cancelled.");
  expect(lck).toContain("LimitlessNo budget or team limit, and free unlimited transfersPlay it onTransfersNext weekYour squad and budget go back to the moment before you played itCancel itNo");
  expect(lck).toContain("An extra transfer you made before it still costs 6 points, and the player you bought is in the squad you get back. Undo that transfer before you play Limitless, because you can't afterwards.");
  expect(lck).toContain("Remake and Limitless can't be played while transfers are already unlimited.");
  vi.resetModules();
  const live = await wholeHelp(await siteAt("/lck/help", "lck", "2027"), "/lck");
  expect(live).toContain("Buffs2one-offs you play");
  expect(live).toContain("A one-off you play in a week: Double Captain or Remake.");
  expect(live).toContain("Remake can't be played while transfers are already unlimited.");
  expect(live).not.toContain("Limitless");
});

test("no LEC page shows hangul or a hangul banner, and its cheer is FIGHTING! (spec/16, The LEC)", async () => {
  const site = await siteAt("/lec", "lck,lec");
  for (const [go, folder] of Object.values(ROUTES)) {
    const path = site.addressOf(go);
    const out = await site.htmlAt(path);
    expect(out, path).toContain(`data-screen="${folder}"`);
    expect(out.match(/.{0,60}[가-힣].{0,20}/)?.[0], path).toBeUndefined();
    expect(out, path).not.toContain('lang="ko"');
  }
  expect(await site.htmlAt("/lec/settings")).not.toContain("Hangul banner");
  expect(await site.htmlAt("/lec/help")).toContain("real LEC players, from Europe&#x27;s League of Legends league");
  const { joinedCheer } = await import("../screens/pick-team-signed-out/words");
  expect(joinedCheer("Baron Steal EU ")).toBe("Baron Steal EU is in. FIGHTING!");
}, EVERY_PAGE_MS);

test("in the LEC a team's full name is the LEC's: Series, the sign-up sheet and Settings name Fnatic, never a code or an LCK team", async () => {
  const site = await siteAt("/lec/settings", "lck,lec");
  const [{ teamName }, { teamOption }, { TEAM_OPTIONS }] = await Promise.all([
    import("../fixtures/competition"),
    import("../screens/pick-team-signed-out/SignUp"),
    import("../screens/settings/form"),
  ]);
  expect(teamName("FNC")).toBe("Fnatic");
  expect(teamName("MKOI")).toBe("Movistar KOI");
  expect(teamName("GEN")).toBe("GEN");
  expect(teamOption("teams:1", "G2").label).toBe("G2 Esports");
  expect(TEAM_OPTIONS).toHaveLength(10);
  expect(TEAM_OPTIONS).toContainEqual({ value: "VIT", label: "Team Vitality" });
  const settings = await site.htmlAt("/lec/settings");
  expect(settings).toContain('alt="FNC crest" style="width:var(--m-settings-crest);height:var(--m-settings-crest)"/></span><span>Fnatic</span>');
  expect(settings).not.toContain("Gen.G");
});

test("an invite's link names no region: it opens the site's first, and its code serves every region (spec/10; #759)", async () => {
  const testers = await siteAt("/invite/AAAA-4TQ1", "lec");
  expect(testers.startsAt("/invite/AAAA-4TQ1")).toBe("/lec/invite/AAAA-4TQ1");
  vi.resetModules();
  const both = await siteAt("/lck", "lck,lec");
  expect(both.INVITE_KEY).toBe(testers.INVITE_KEY);
});

test("an address goes to its page's one in its region: `/points` to `/lck/points`; bare flol.gg on a one-region site to its Home", async () => {
  const { startsAt } = await siteAt("/lck", "lck,lec");
  expect(startsAt("/")).toBe("/lck");
  vi.resetModules();
  expect((await siteAt("/", "lck")).startsAt("/")).toBe("/lck");
  // On both regions bare flol.gg is the chooser, in no region (chooser.test.tsx).
  vi.resetModules();
  expect((await siteAt("/", "lck,lec")).startsAt("/")).toBe("/");
  expect(startsAt("/lck/")).toBe("/lck");
  expect(startsAt("/points?a=1#x")).toBe("/lck/points?a=1#x");
  expect(startsAt("/LCK/Points/02/")).toBe("/lck/points/2");
  expect(startsAt("/lck/schedule?tab=Teams")).toBe("/lck/schedule?tab=Teams");
  expect(startsAt("/lck/nope")).toBe("/lck/nope");
});

test("a copied league link and a kept squad are their region's", async () => {
  const lec = await siteAt("/lec/leagues", "lck,lec");
  expect(lec.joinLink({ code: "GANK-4TQ1", id: "k57abc" })).toBe("https://flol.gg/lec/leagues/join/GANK-4TQ1?league=k57abc");
  vi.resetModules();
  const lck = await siteAt("/lck/leagues", "lck,lec");
  expect(lck.GUEST_SQUAD_KEY).not.toBe(lec.GUEST_SQUAD_KEY);
  expect(lck.GUEST_LEAGUE_KEY).not.toBe(lec.GUEST_LEAGUE_KEY);
});

test("a region the site doesn't open says so, its address kept, every link in the open one", async () => {
  const site = await siteAt("/lck/points", "lec");
  expect(site.startsAt("/lck/points")).toBe("/lck/points");
  const out = await site.htmlAt("/lck/points");
  expect(out).toContain('data-screen="not-found"');
  expect(out).toMatch(/<h1[^>]*>The LCK isn&#x27;t open yet<\/h1>/);
  expect(out).toContain("<title>The LCK isn&#x27;t open yet · Flol</title>");
  expect(out).toContain('href="/lec"');
  expect(out).not.toContain('href="/lck');
});

test("a site on 2026 shows and asks for the simulated season, and every page draws", async () => {
  const site = await siteAt("/lck", "lck", "2026");
  expect(site.REGION_SEASON).toEqual({ competition: "LCK", year: 2026 });
  expect(site.SEASON_DATA.gameweeks).toHaveLength(18);
  for (const path of ["/lck", "/lck/pick-team", "/lck/transfers", "/lck/points", "/lck/leagues", "/lck/stats", "/lck/schedule", "/lck/help"]) {
    expect(await site.htmlAt(path), path).not.toContain('class="state__title"');
  }
});
