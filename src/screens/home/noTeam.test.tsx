// @vitest-environment node
// A signed-in manager with no team yet sees the pick-a-team start on Home, as a visitor does (spec/12, Home; Craig, 8 Dec 2026).
import { createMemoryHistory, RouterContextProvider } from "@tanstack/react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { makeRouter } from "../../app/router";
import { HOME_LIVE } from "./fixtures";
import { ServerHome } from "./index";

const server = vi.hoisted(() => ({ hasTeam: undefined as boolean | undefined, asked: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (_query: unknown, args: unknown) => {
    server.asked.push(args);
    return args === "skip" ? undefined : server.hasTeam;
  },
}));

const signedIn = vi.hoisted(() => ({ value: true }));
vi.mock("../../parts", async (actual) => ({
  ...(await actual<typeof import("../../parts")>()),
  useSignIn: () => ({ open: [], signedIn: signedIn.value, signedOut: !signedIn.value, signIn: async () => {}, signOut: async () => {} }),
}));

beforeEach(() => {
  server.asked = [];
  signedIn.value = true;
});

const home = () =>
  renderToStaticMarkup(
    <RouterContextProvider router={makeRouter(createMemoryHistory({ initialEntries: ["/"] }))}>
      <ServerHome />
    </RouterContextProvider>,
  );

test("with no team, Home sends him to the pick-a-team page, not the made-up team", () => {
  server.hasTeam = false;
  expect(home()).not.toContain(HOME_LIVE.team);
});

test("with a team, or while the answer is coming, Home shows", () => {
  for (const answer of [true, undefined]) {
    server.hasTeam = answer;
    expect(home()).toContain(HOME_LIVE.team);
  }
});

test("a visitor lands on the pick-a-team page, never a made-up team, and the server isn't asked (spec/09, Picking as a guest)", () => {
  signedIn.value = false;
  expect(home()).not.toContain(HOME_LIVE.team);
  expect(server.asked).toEqual(["skip"]);
});
