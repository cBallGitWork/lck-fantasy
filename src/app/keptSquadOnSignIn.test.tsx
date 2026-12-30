// @vitest-environment node
// Spec/09, Signing in again: the guest squad is dropped on log-in, with no question, whichever page the log-in came back to,
// in every region where the account has a team (#1242).
import { getFunctionName, type FunctionReference } from "convex/server";
import type { EffectCallback } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MS_PER_MINUTE } from "../../shared/time";
import type { SignIn } from "../parts";
import { COMPETITION_ID } from "../screens/pick-team-signed-out/fixtures";
import { WEEK } from "../testing/serverWeek";
import { keptStorage, stubStorage } from "../testing/storage";

/** What the fake server answers, by competition: whether the account has a team there, and its week. */
const server = vi.hoisted(() => ({
  hasTeam: {} as Record<string, boolean | Error | undefined>,
  week: {} as Record<string, unknown>,
  asked: [] as { name: string; args: unknown }[],
}));
vi.mock("convex/react", async (actual) => {
  const answer = (query: FunctionReference<"query">, args: unknown) => {
    const name = getFunctionName(query);
    server.asked.push({ name, args });
    if (args === "skip") return undefined;
    const competition = (args as { competition?: string } | undefined)?.competition ?? "";
    if (name === "signIn/store:hasTeam") return server.hasTeam[competition];
    if (name === "squads/weekStore:myWeek") return server.week[competition];
    return undefined;
  };
  return {
    ...(await actual<typeof import("convex/react")>()),
    useConvexAuth: () => ({ isAuthenticated: true, isLoading: false }),
    useQuery: answer,
    useQueries: (queries: Record<string, { query: FunctionReference<"query">; args: unknown }>) =>
      Object.fromEntries(Object.entries(queries).map(([key, { query, args }]) => [key, answer(query, args)])),
  };
});
vi.mock("@convex-dev/auth/react", () => ({ ConvexAuthProvider: ({ children }: { children: unknown }) => children, useAuthActions: () => ({}) }));
vi.mock("@tanstack/react-router", async (actual) => ({ ...(await actual<typeof import("@tanstack/react-router")>()), RouterProvider: () => null }));
// The sign-in the pages are handed, kept on each draw.
const seen = vi.hoisted(() => ({ signIn: undefined as SignIn | undefined }));
vi.mock("../parts", async (actual) => ({
  ...(await actual<typeof import("../parts")>()),
  SignInProvider: ({ value, children }: { value: SignIn; children: unknown }) => {
    seen.signIn = value;
    return children;
  },
}));

// A static render never runs an effect, so each is held for `afterRender` to run, as the browser does.
const effects = vi.hoisted(() => [] as EffectCallback[]);
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useEffect: (effect: EffectCallback) => void effects.push(effect),
}));
const afterRender = () => effects.splice(0).forEach((effect) => effect());

let browser: Storage;

beforeEach(() => {
  vi.resetModules();
  effects.length = 0;
  server.asked = [];
  server.hasTeam = { LCK: true, LEC: true };
  server.week = { LCK: WEEK, LEC: WEEK };
  seen.signIn = undefined;
  browser = keptStorage() as Storage;
  stubStorage(browser);
});
afterEach(() => void vi.unstubAllGlobals());

/**
 * The app as it opens at `path` on a site that opens `regions`, back from a sign-in (Convex Auth's code in the address) or not,
 * with a guest squad kept for each region and an invite.
 */
async function openAt(path: string, { back = true, regions = "lck" } = {}) {
  const location = { pathname: path, search: back ? "?code=abc" : "", origin: "https://flol.gg" };
  vi.stubGlobal("location", location);
  vi.stubGlobal("window", { location });
  vi.stubGlobal("__FLOL_REGIONS__", regions);
  vi.stubGlobal("__FLOL_YEAR__", "");
  const [app, guest] = await Promise.all([import("./app"), import("../screens/pick-team-signed-out/guestSquad")]);
  for (const region of ["LCK", "LEC"]) browser.setItem(guest.keysOf(region).squad, JSON.stringify({ competitionId: COMPETITION_ID, squad: WEEK.squad }));
  guest.keepInviteCode(browser, "TEST-1");
  renderToStaticMarkup(app.appTree(app.convexClient("https://example.convex.cloud")));
  const dropping = seen.signIn?.droppingKept;
  afterRender();
  const kept = (region: string) => browser.getItem(guest.keysOf(region).squad);
  return { kept, invite: () => browser.getItem(guest.INVITE_KEY), dropping };
}

const askedWeek = () => server.asked.filter(({ name, args }) => name === "squads/weekStore:myWeek" && args !== "skip").map(({ args }) => args);

test("logging in from Points to an account with a team drops the kept squad and invite", async () => {
  const site = await openAt("/points");
  expect(askedWeek()).toContainEqual({ competition: "LCK", year: 2027 });
  expect(site.kept("LCK")).toBeNull();
  expect(site.invite()).toBeNull();
});

test("with a new split's team still to pick, its picking open, the squad started for it is kept", async () => {
  server.week.LCK = { ...WEEK, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: null, opensSplit: true } };
  const site = await openAt("/points");
  expect(site.kept("LCK")).not.toBeNull();
  expect(site.invite()).toBe("TEST-1");
});

test("a new split whose picking hasn't opened yet drops it, as the pick-a-team page wants no new team yet", async () => {
  const opensAt = Date.UTC(2027, 0, 14);
  // By the sim's clock, so the test holds whatever the day it runs (#1212).
  server.week.LCK = { ...WEEK, simNow: opensAt - MS_PER_MINUTE, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt, opensSplit: true } };
  expect((await openAt("/points")).kept("LCK")).toBeNull();
});

test("#1212: once that picking has opened by the page's clock, the squad is kept", async () => {
  const opensAt = Date.UTC(2027, 0, 14);
  server.week.LCK = { ...WEEK, simNow: opensAt, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt, opensSplit: true } };
  expect((await openAt("/points")).kept("LCK")).not.toBeNull();
});

test("until the week has loaded, nothing is dropped, and the chooser is told to wait", async () => {
  server.week.LCK = undefined;
  const site = await openAt("/points");
  expect(site.kept("LCK")).not.toBeNull();
  expect(site.dropping).toBe(true);
});

test("a signed-in load that isn't back from a sign-in keeps them: the invite is every region's", async () => {
  const site = await openAt("/points", { back: false });
  expect(askedWeek()).toEqual([]);
  expect(site.invite()).toBe("TEST-1");
  expect(site.dropping).toBe(false);
});

test("#1242: back from a log-in on the chooser, the LCK squad is gone before it goes on", async () => {
  const { rememberView, VIEW_KEYS } = await import("../parts");
  rememberView(VIEW_KEYS.region, "lck");
  server.hasTeam.LEC = false;
  const site = await openAt("/", { regions: "lck,lec" });
  expect(site.kept("LCK")).toBeNull();
  // No team in the LEC: its squad waits for its sign-up.
  expect(site.kept("LEC")).not.toBeNull();
});

test("#1242: back on an LEC page with teams in both regions, both kept squads are gone", async () => {
  const site = await openAt("/lec/points", { regions: "lck,lec" });
  expect(site.kept("LCK")).toBeNull();
  expect(site.kept("LEC")).toBeNull();
  expect(site.invite()).toBeNull();
});

test("#1242: a region's read that fails is said, and every squad stays kept for the next log-in", async () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  server.hasTeam.LEC = new Error("LEC down");
  const site = await openAt("/lec/points", { regions: "lck,lec" });
  expect(said).toHaveBeenCalledWith(expect.stringContaining("can't be checked"), server.hasTeam.LEC);
  expect(site.kept("LCK")).not.toBeNull();
  expect(site.invite()).toBe("TEST-1");
  said.mockRestore();
});

test("#1242: a region with a new split's team still to pick keeps its squad and the invite; the other's squad goes", async () => {
  server.week.LCK = { ...WEEK, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: null, opensSplit: true } };
  const site = await openAt("/lec/points", { regions: "lck,lec" });
  expect(site.kept("LCK")).not.toBeNull();
  expect(site.kept("LEC")).toBeNull();
  expect(site.invite()).toBe("TEST-1");
});
