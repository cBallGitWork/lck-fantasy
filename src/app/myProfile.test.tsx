// @vitest-environment node
// The manager's own id, for the menu's My profile, on the read that gives the top bar its team name: this region's, never
// another's, and none for a team that is only in another (spec/16, Profile and following; Craig, 31 Dec 2026).
import { getFunctionName, type FunctionReference } from "convex/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SAMPLE_MANAGER } from "../fixtures/sampleManager";
import type { SignIn } from "../parts";

/** The account's team by competition, as the fake server holds it, and what it was asked. */
const server = vi.hoisted(() => ({ teams: {} as Record<string, unknown>, signedIn: true, asked: [] as string[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useConvexAuth: () => ({ isAuthenticated: server.signedIn, isLoading: false }),
  useQueries: () => ({}),
  useQuery: (query: FunctionReference<"query">, args?: { competition?: string } | "skip") => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    server.asked.push(name);
    const team = server.teams[args?.competition ?? ""] ?? null;
    return name === "signIn/store:myTeam" ? team : name === "signIn/store:hasTeam" ? team !== null : undefined;
  },
}));
vi.mock("@convex-dev/auth/react", () => ({ ConvexAuthProvider: ({ children }: { children: unknown }) => children, useAuthActions: () => ({}) }));
vi.mock("@tanstack/react-router", async (actual) => ({ ...(await actual<typeof import("@tanstack/react-router")>()), RouterProvider: () => null }));
const seen = vi.hoisted(() => ({ signIn: undefined as SignIn | undefined }));
vi.mock("../parts", async (actual) => ({
  ...(await actual<typeof import("../parts")>()),
  SignInProvider: ({ value, children }: { value: SignIn; children: unknown }) => {
    seen.signIn = value;
    return children;
  },
}));

const BOTH = { LCK: { entry: "k1", teamName: "Sam's Nine" }, LEC: { entry: "e1", teamName: "Caps Lock" } };

beforeEach(() => {
  vi.resetModules();
  Object.assign(server, { teams: BOTH, signedIn: true, asked: [] });
  seen.signIn = undefined;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** What the pages are handed of the sign-in, the app opened at `path` on a site with both regions. */
async function handedAt(path: string) {
  const location = { pathname: path, search: "", origin: "https://flol.gg" };
  vi.stubGlobal("location", location);
  vi.stubGlobal("window", { location });
  vi.stubGlobal("__FLOL_REGIONS__", "lck,lec");
  vi.stubGlobal("__FLOL_YEAR__", "");
  const app = await import("./app");
  renderToStaticMarkup(app.appTree(app.convexClient("https://example.convex.cloud")));
  return seen.signIn;
}

test("each region hands on its own team and its own id, on one read", async () => {
  expect(await handedAt("/lec/leagues")).toMatchObject({ teamName: "Caps Lock", managerId: "e1", noTeam: false });
  expect(server.asked.filter((name) => /myTeam/.test(name))).toEqual(["signIn/store:myTeam"]);
  vi.resetModules();
  expect(await handedAt("/lck/leagues")).toMatchObject({ teamName: "Sam's Nine", managerId: "k1", noTeam: false });
});

test("a team in the LCK alone gives no id in the LEC, and a visitor has none", async () => {
  server.teams = { LCK: BOTH.LCK };
  expect(await handedAt("/lec/leagues")).toMatchObject({ teamName: null, managerId: null, noTeam: true });
  vi.resetModules();
  server.signedIn = false;
  expect(await handedAt("/lck/leagues")).toMatchObject({ teamName: null, managerId: null });
});

test("with no server the pages are handed the made-up manager's id, and nobody is signed in", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const app = await import("./app");
  renderToStaticMarkup(app.appTree(app.convexClient(undefined)));
  expect(seen.signIn).toMatchObject({ managerId: SAMPLE_MANAGER.id, signedIn: false, signedOut: false });
});
