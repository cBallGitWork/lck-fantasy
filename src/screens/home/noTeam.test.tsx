// @vitest-environment node
// A signed-in manager with no team yet sees the pick-a-team start on Home, as a visitor does (spec/12, Home; Craig, 8 Dec 2026).
import { createMemoryHistory, RouterContextProvider } from "@tanstack/react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { makeRouter } from "../../app/router";
import { HOME_LIVE } from "./fixtures";
import { HomeScreen, ServerHome } from "./index";

const server = vi.hoisted(() => ({ hasTeam: undefined as boolean | undefined, asked: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (_query: unknown, args: unknown) => {
    server.asked.push(args);
    return args === "skip" ? undefined : server.hasTeam;
  },
}));

const signIn = vi.hoisted(() => ({ signedIn: true, signedOut: false }));
vi.mock("../../parts", async (actual) => ({
  ...(await actual<typeof import("../../parts")>()),
  useSignIn: () => ({ open: [], ...signIn, signIn: async () => {}, signOut: async () => {} }),
}));

beforeEach(() => {
  server.asked = [];
  Object.assign(signIn, { signedIn: true, signedOut: false });
});

const home = (page = <ServerHome />) =>
  renderToStaticMarkup(
    <RouterContextProvider router={makeRouter(createMemoryHistory({ initialEntries: ["/"] }))}>
      {page}
    </RouterContextProvider>,
  );

test("with no team, Home sends him to the pick-a-team page, not the made-up team", () => {
  server.hasTeam = false;
  expect(home()).not.toContain(HOME_LIVE.team);
});

test("with a team, Home shows", () => {
  server.hasTeam = true;
  expect(home()).toContain(HOME_LIVE.team);
});

/** The loading bars, and nothing of the made-up team's. */
const expectLoading = (markup: string) => {
  expect(markup).toContain("state-loading__bar");
  expect(markup).not.toContain(HOME_LIVE.team);
  expect(markup).not.toContain("home__tier");
};

test("until sign-in is known, Home shows the loading bars, not the made-up team (plate.md, States)", () => {
  signIn.signedIn = false;
  expectLoading(home());
});

test("signed in, until the server says whether he has a team, Home shows the loading bars", () => {
  server.hasTeam = undefined;
  expectLoading(home());
});

test("with no server, Home shows the made-up season", () => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  signIn.signedIn = false;
  expect(home(<HomeScreen />)).toContain(HOME_LIVE.team);
  vi.unstubAllEnvs();
});

test("a visitor lands on the pick-a-team page, never a made-up team, and the server isn't asked (spec/09, Picking as a guest)", () => {
  Object.assign(signIn, { signedIn: false, signedOut: true });
  expect(home()).not.toContain(HOME_LIVE.team);
  expect(server.asked).toEqual(["skip"]);
});
