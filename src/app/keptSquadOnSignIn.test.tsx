// @vitest-environment node
// Spec/09, Signing in again: the guest squad is dropped on log-in, with no question, whichever page the log-in came back to.
import { getFunctionName, type FunctionReference } from "convex/server";
import type { EffectCallback } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { REGION_SEASON } from "../../shared/region";
import { MS_PER_MINUTE } from "../../shared/time";
import { GUEST_SQUAD_KEY, INVITE_KEY, keepGuestSquad, keepInviteCode } from "../screens/pick-team-signed-out/guestSquad";
import { COMPETITION_ID } from "../screens/pick-team-signed-out/fixtures";
import { WEEK } from "../testing/serverWeek";
import { keptStorage, stubStorage } from "../testing/storage";
import { appTree, convexClient } from "./app";

const server = vi.hoisted(() => ({ week: undefined as unknown, asked: {} as Record<string, unknown> }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useConvexAuth: () => ({ isAuthenticated: true, isLoading: false }),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    const name = getFunctionName(query);
    server.asked[name] = args;
    if (args === "skip") return undefined;
    if (name === "signIn/store:hasTeam") return true;
    if (name === "squads/weekStore:myWeek") return server.week;
    return undefined;
  },
}));
vi.mock("@convex-dev/auth/react", () => ({ ConvexAuthProvider: ({ children }: { children: unknown }) => children, useAuthActions: () => ({}) }));
vi.mock("@tanstack/react-router", async (actual) => ({ ...(await actual<typeof import("@tanstack/react-router")>()), RouterProvider: () => null }));

// A static render never runs an effect, so each is held for `afterRender` to run, as the browser does.
const effects = vi.hoisted(() => [] as EffectCallback[]);
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useEffect: (effect: EffectCallback) => void effects.push(effect),
}));
const afterRender = () => effects.splice(0).forEach((effect) => effect());

let browser: Storage;

beforeEach(() => {
  effects.length = 0;
  server.asked = {};
  server.week = WEEK;
  browser = keptStorage() as Storage;
  stubStorage(browser);
  keepGuestSquad(browser, COMPETITION_ID, WEEK.squad);
  keepInviteCode(browser, "TEST-1");
});

/** The app as it opens on Points, back from a sign-in (Convex Auth's code in the address) or not. */
function openOnPoints(backFromSignIn: boolean) {
  vi.stubGlobal("window", { location: { pathname: "/points", search: backFromSignIn ? "?code=abc" : "" } });
  renderToStaticMarkup(appTree(convexClient("https://example.convex.cloud")));
  afterRender();
}

test("logging in from Points to an account with a team drops the kept squad and invite", () => {
  openOnPoints(true);
  expect(server.asked["squads/weekStore:myWeek"]).toEqual(REGION_SEASON);
  expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
  expect(browser.getItem(INVITE_KEY)).toBeNull();
});

test("with a new split's team still to pick, its picking open, the squad started for it is kept", () => {
  server.week = { ...WEEK, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: null, opensSplit: true } };
  openOnPoints(true);
  expect(browser.getItem(GUEST_SQUAD_KEY)).not.toBeNull();
});

test("a new split whose picking hasn't opened yet drops it, as the pick-a-team page wants no new team yet", () => {
  const opensAt = Date.UTC(2027, 0, 14);
  // By the sim's clock, so the test holds whatever the day it runs (#1212).
  server.week = { ...WEEK, simNow: opensAt - MS_PER_MINUTE, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt, opensSplit: true } };
  openOnPoints(true);
  expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
});

test("#1212: once that picking has opened by the page's clock, the squad is kept, though the server's answer, read before, says shut", () => {
  const opensAt = Date.UTC(2027, 0, 14);
  server.week = { ...WEEK, simNow: opensAt, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt, opensSplit: true } };
  openOnPoints(true);
  expect(browser.getItem(GUEST_SQUAD_KEY)).not.toBeNull();
});

test("until the week has loaded, nothing is dropped", () => {
  server.week = undefined;
  openOnPoints(true);
  expect(browser.getItem(GUEST_SQUAD_KEY)).not.toBeNull();
});

test("a signed-in load that isn't back from a sign-in keeps them: the invite is every region's", () => {
  openOnPoints(false);
  expect(server.asked["squads/weekStore:myWeek"]).toBe("skip");
  expect(browser.getItem(INVITE_KEY)).toBe("TEST-1");
});
