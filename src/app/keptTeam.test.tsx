// @vitest-environment node
import { getFunctionName, type FunctionReference } from "convex/server";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { REGION_SEASON } from "../../shared/region";
import { appTree, convexClient } from "./app";

// The app with no page in it, so what it asks the server is what it asks on every page.
const server = vi.hoisted(() => ({ signedIn: true, asked: {} as Record<string, unknown> }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useConvexAuth: () => ({ isAuthenticated: server.signedIn, isLoading: false }),
  useQueries: () => ({}),
  useQuery: (query: FunctionReference<"query">, args: unknown) => void (server.asked[getFunctionName(query)] = args),
}));
vi.mock("@convex-dev/auth/react", () => ({ ConvexAuthProvider: ({ children }: { children: unknown }) => children, useAuthActions: () => ({}) }));
vi.mock("@tanstack/react-router", async (actual) => ({ ...(await actual<typeof import("@tanstack/react-router")>()), RouterProvider: () => null }));

beforeEach(() => {
  server.asked = {};
});

test("signed in, the app keeps the has-a-team answer on every page, so coming back to Home doesn't load again", () => {
  server.signedIn = true;
  renderToStaticMarkup(appTree(convexClient("https://example.convex.cloud")));
  expect(server.asked["signIn/store:hasTeam"]).toEqual(REGION_SEASON);
  expect(server.asked["signIn/store:myTeam"]).toEqual(REGION_SEASON);
});

test("signed in, the app asks whether the account is an admin; for a visitor it never does", () => {
  for (const [signedIn, asked] of [[true, {}], [false, "skip"]] as const) {
    server.signedIn = signedIn;
    renderToStaticMarkup(appTree(convexClient("https://example.convex.cloud")));
    expect(server.asked["admin/access:amAdmin"]).toEqual(asked);
  }
});

test("signed in, the app asks for the zone picked in Settings, for every page's times; for a visitor it never does", () => {
  for (const [signedIn, asked] of [[true, {}], [false, "skip"]] as const) {
    server.signedIn = signedIn;
    renderToStaticMarkup(appTree(convexClient("https://example.convex.cloud")));
    expect(server.asked["signIn/store:myTimeZone"]).toEqual(asked);
  }
});

test("a visitor's team is never asked for", () => {
  server.signedIn = false;
  renderToStaticMarkup(appTree(convexClient("https://example.convex.cloud")));
  expect(server.asked["signIn/store:hasTeam"]).toBe("skip");
  expect(server.asked["signIn/store:myTeam"]).toBe("skip");
});
