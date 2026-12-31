// @vitest-environment node
// The break between two splits on a deployment (spec/03, Between the splits): when it starts and ends, and what
// Pick Team and Transfers show in it (docs/design/approved/between-splits/).
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { SPLIT_COUNT } from "../../shared/region";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { NO_SIGN_IN, SEASON_OVER } from "../parts";
import { PATHS } from "../paths";
import { WORDS as PICK_TEAM } from "../screens/pick-team/words";
import { WORDS as TRANSFERS } from "../screens/transfers/words";
import { expectInOrder, htmlAt, plain } from "../testing/render";
import { keptStorage, stubStorage } from "../testing/storage";
import { DEADLINE, ON_SALE, SCHEDULE, WEEK } from "../testing/serverWeek";
import { breakOf, inBreak } from "./betweenSplits";
import { needsNewTeam } from "./week";

const OPENS = Date.UTC(2027, 6, 7, 7, 45);
const NEXT = { split: 2, name: "Split 2", opensAt: OPENS, deadline: OPENS + 14 * MS_PER_DAY };
const READ = { simNow: OPENS - 9 * MS_PER_DAY - 4 * MS_PER_HOUR, split: 1, name: "Split 1", gameweek: 11, next: NEXT as typeof NEXT | null, teams: [] };

const server = vi.hoisted(() => ({ between: undefined as unknown, lastDays: undefined as unknown, week: undefined as unknown, locked: undefined as unknown, market: undefined as unknown }));
const ROW = { entry: "me", rank: 1, move: 3, teamName: "Sam's Nine", manager: null, country: "GB", week: 40, total: 1187, mine: true, hasTier: true, chase: null };
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":hasTeam")) return true;
    if (name.endsWith(":betweenSplits")) return server.between;
    if (name.endsWith(":lastDays")) return server.lastDays;
    if (name.endsWith(":myWeek")) return (args as { locked?: boolean }).locked ? server.locked : server.week;
    if (name.endsWith(":frontDoor")) return server.market;
    if (name.endsWith(":teamRosters")) return [{ team: "KT", picks: ON_SALE }];
    if (name.endsWith(":weekSchedule")) return SCHEDULE;
    if (name.endsWith(":seasonStats")) return null;
    if (name.endsWith(":homeFacts")) return { teamName: "Sam's Nine" };
    if (name.endsWith(":myLeagues")) return { leagues: [{ id: "all", kind: "overall", name: "Overall" }] };
    if (name.endsWith(":newsList")) return [];
    return undefined;
  },
  useQueries: (asked: object) => Object.fromEntries(Object.keys(asked).map((key) => [key, { rows: [ROW], week: 11, size: 1, runs: [] }])),
  useMutation: () => async () => null,
}));

// A static render never moves on, so where the page sends him is drawn instead.
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) => <i data-sent-to={to} data-replace={replace} />,
}));
const TO_PICK_YOUR_SQUAD = `data-sent-to="${PATHS.createTeam}" data-replace="true"`;

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => {
  stubStorage(keptStorage() as Storage);
  server.between = READ;
  server.lastDays = null;
  server.week = undefined;
  server.locked = undefined;
  server.market = { picks: ON_SALE, teams: [] };
});

describe("the break", () => {
  test("lasts until the next split's transfers open, to the minute", () => {
    expect(inBreak(READ, OPENS - 1)).toBe(true);
    expect(inBreak(READ, OPENS)).toBe(false);
  });

  test("with no dates out yet it is a break while a split is still to come, and the season's end after the last", () => {
    expect(inBreak({ split: 1, next: null }, OPENS, 2)).toBe(true);
    expect(inBreak({ split: 2, next: null }, OPENS, 2)).toBe(false);
  });

  test("its times are the manager's own, each day with its date", () => {
    expect(breakOf(READ, "9d 4h 0m", "Europe/London")).toMatchObject({ over: "Split 1", gameweek: 11, next: { split: "Split 2", opens: "Wed 7 Jul 8:45am", countdown: "9d 4h 0m", firstDeadline: "Wed 21 Jul 8:45am" } });
  });
});

describe("a new split's team (spec/03; Craig, 25 Dec 2026)", () => {
  const anew = (transfers: Partial<typeof WEEK.transfers>, startsAnew = true) => ({ ...WEEK, startsAnew, transfers: { ...WEEK.transfers, ...transfers } });

  test("is picked first once transfers open, and in the hour after a missed deadline; not while the break shuts them", () => {
    const before = OPENS - MS_PER_MINUTE;
    expect(needsNewTeam(anew({ opensSplit: true }), before)).toBe(true);
    expect(needsNewTeam(anew({ opensAt: OPENS }), before)).toBe(true);
    expect(needsNewTeam(anew({ opensAt: OPENS, opensSplit: true }), before)).toBe(false);
    expect(needsNewTeam(anew({ opensSplit: true }, false), before)).toBe(false);
  });

  // #1212: the server's answer, read before transfers open, still says shut; the page's clock says they have.
  test("by the page's clock, from the minute transfers open, though the server's last answer still has them shut", () => {
    expect(needsNewTeam(anew({ opensAt: OPENS, opensSplit: true }), OPENS)).toBe(true);
    expect(needsNewTeam(anew({ opensAt: OPENS, opensSplit: true }, false), OPENS)).toBe(false);
  });

  test.each([PATHS.pickTeam, PATHS.transfers])("%s left open on the break goes to Pick your squad as transfers open, not the wiped team (#1212)", async (path) => {
    const at = (now: number) => {
      server.between = { ...READ, simNow: now };
      server.week = { ...anew({ opensAt: OPENS, opensSplit: true }), simNow: now };
      return htmlAt(path, { ...NO_SIGN_IN, signedIn: true });
    };
    const opened = await at(OPENS);
    expect(opened).toContain(TO_PICK_YOUR_SQUAD);
    expect(plain(opened)).not.toMatch(/Zeus|Ruler|Split 1 is over|Transfers open/);
    const before = await at(OPENS - MS_PER_MINUTE);
    expect(plain(before)).toContain("Split 1 is over");
    expect(before).not.toContain(TO_PICK_YOUR_SQUAD);
  });

  test.each([PATHS.pickTeam, PATHS.transfers])("%s never shows the wiped team while it is still to pick", async (path) => {
    server.between = null;
    server.week = anew({ opensSplit: true });
    expect(plain(await htmlAt(path, { ...NO_SIGN_IN, signedIn: true }))).not.toMatch(/Zeus|Ruler/);
    server.week = WEEK;
    expect(plain(await htmlAt(path, { ...NO_SIGN_IN, signedIn: true }))).toMatch(/Zeus/);
  });
});

/** The split's last week an hour past its deadline, the next split's weeks not out yet. */
const LOCKED_WEEK = { between: null, week: null, market: null, locked: { ...WEEK, simNow: DEADLINE + MS_PER_HOUR, nextDeadline: null, carriesInto: null } };

describe.each([PATHS.pickTeam, PATHS.transfers])("%s once every deadline stored has passed (spec/03; #1077)", (path) => {
  const page = async () => plain(await htmlAt(path, { ...NO_SIGN_IN, signedIn: true }));

  test("shows the locked team while the split's last week is played, the next split's weeks not out yet", async () => {
    Object.assign(server, LOCKED_WEEK);
    const out = await page();
    // Bidi is Bdd's new name, so the names are the server's too.
    expectInOrder(out, ["Week 4", "Zeus", "Bidi"]);
    expect(out).not.toContain(SEASON_OVER.title);
  });

  test("its Save, or Review and confirm, is off, as nothing can change", async () => {
    Object.assign(server, LOCKED_WEEK);
    const out = await htmlAt(path, { ...NO_SIGN_IN, signedIn: true });
    expect(out).toContain(path === PATHS.pickTeam ? PICK_TEAM.locked : TRANSFERS.passed);
    expect(out).not.toContain(TRANSFERS.loading);
    const keys = out.match(/<button[^>]*main-action__key[^>]*>/g) ?? [];
    expect(keys).toHaveLength(1);
    expect(keys[0]).toContain('disabled=""');
  });

  test("says the season's over only with no such week, and nothing before it is known", async () => {
    Object.assign(server, { between: null, week: null, market: null });
    expect(await page()).not.toContain(SEASON_OVER.title);
    server.locked = null;
    expectInOrder(await page(), [SEASON_OVER.title, SEASON_OVER.line]);
  });
});

// spec/09 (Craig, 30 Dec 2026, #1354): a manager who saved no team that split, in its last days.
describe.each([PATHS.pickTeam, PATHS.transfers])("%s with no team in a split's last days", (path) => {
  const page = () => htmlAt(path, { ...NO_SIGN_IN, signedIn: true });
  const NO_TEAM = { between: null, week: null, locked: null, market: null };

  test("with the next split's dates not out, shows the break's empty squad, nothing to tap, not the season's end", async () => {
    Object.assign(server, NO_TEAM, { lastDays: { ...READ, next: null } });
    const out = await page();
    expect(out.match(/empty-slot--shut/g)).toHaveLength(9);
    expect(out.slice(out.indexOf('class="empty-squad'), out.indexOf("<aside"))).not.toMatch(/<button|<a |tabindex/);
    expect(out).not.toMatch(/rift-map|Save team|Review and confirm/);
    expect(plain(out)).toContain("Split 1 is over");
    expect(plain(out)).not.toContain(SEASON_OVER.title);
  });

  test("in the season's last split it is the season's end", async () => {
    Object.assign(server, NO_TEAM, { lastDays: { ...READ, split: SPLIT_COUNT, next: null } });
    expect(plain(await page())).toContain(SEASON_OVER.title);
  });

  test("with the next split's dates in, its first week is the page, as before its transfers open", async () => {
    Object.assign(server, NO_TEAM, { week: { ...WEEK, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: OPENS, opensSplit: true } } });
    const out = await page();
    expect(out).not.toMatch(/empty-slot--shut/);
    expect(plain(out)).not.toMatch(new RegExp(`Split 1 is over|${SEASON_OVER.title}`));
    expect(plain(out)).toContain("Transfers open");
  });
});

describe.each([["Pick Team", PATHS.pickTeam], ["Transfers", PATHS.transfers]])("%s between the splits", (name, path) => {
  const page = () => htmlAt(path, { ...NO_SIGN_IN, signedIn: true });

  test("says the split is over and when transfers open, beside the season so far", async () => {
    const out = plain(await page());
    expectInOrder(out, [`${name}Split 1 is over`, "Transfers open", "7 Jul", "9d 4h 0m", "Bench", "LCK 2027", "Overall", "1", "Points", "1,187", "Split 2", "First deadline", "21 Jul"]);
  });

  test("has nine empty places and nothing in them to tap, no save and no Rift", async () => {
    const out = await page();
    expect(out.match(/empty-slot--shut/g)).toHaveLength(9);
    expect(out.slice(out.indexOf('class="empty-squad'), out.indexOf("<aside"))).not.toMatch(/<button|<a |tabindex/);
    expect(out).not.toMatch(/rift-map|Save team|Review and confirm/);
  });

  test("with no dates yet, says only that the split is over", async () => {
    server.between = { ...READ, next: null };
    const out = plain(await page());
    expect(out.match(/Split 1 is over/g)).toHaveLength(1);
    expect(out).not.toMatch(/Transfers open|First deadline|Split 2/);
  });

  test("waits for the break to load before it shows a squad", async () => {
    server.between = undefined;
    expect(plain(await page())).not.toContain("Split 1 is over");
  });
});
