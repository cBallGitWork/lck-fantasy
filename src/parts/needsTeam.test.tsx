// @vitest-environment node
// A signed-in manager with no team yet is sent to pick one from Home (spec/12, Home; Craig, 8 Dec 2026) and from
// Points, whichever week he opens (spec/12, The pages; Craig, 23 Dec 2026).
import { getFunctionName, type FunctionReference } from "convex/server";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { REGION_SEASON } from "../../shared/region";
import { LandingScreen } from "../app/router";
import { PATHS } from "../paths";
import { HOME_LIVE } from "../screens/home/fixtures";
import { htmlAt } from "../testing/render";
import { NO_SIGN_IN, type SignIn } from "./index";

const server = vi.hoisted(() => ({ hasTeam: undefined as boolean | undefined, asked: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  // Only whether he has a team is answered: a page's own reads never land.
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    server.asked.push(args);
    return args === "skip" || !getFunctionName(query).endsWith(":hasTeam") ? undefined : server.hasTeam;
  },
  useQueries: () => ({}),
  useMutation: () => async () => null,
}));

// A static render never moves on, so where the page sends him is drawn instead.
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) => <i data-sent-to={to} data-replace={replace} />,
}));

const SIGNED_IN: SignIn = { ...NO_SIGN_IN, signedIn: true };
const TO_PICK_A_TEAM = `data-sent-to="${PATHS.createTeam}" data-replace="true"`;

beforeEach(() => {
  server.asked = [];
  server.hasTeam = undefined;
  vi.stubEnv("VITE_CONVEX_URL", "https://flol.example");
  return () => vi.unstubAllEnvs();
});

/** The loading bars, and nothing of the made-up team's. */
const expectLoading = (markup: string) => {
  expect(markup).toContain("state-loading__bar");
  expect(markup).not.toContain(HOME_LIVE.teamName);
  expect(markup).not.toContain("data-sent-to");
};

describe.each([PATHS.home, PATHS.points, "/points/2", "/points/99", PATHS.live])("%s", (path) => {
  test("with no team, it sends him to the pick-a-team page, not the made-up team", async () => {
    server.hasTeam = false;
    const out = await htmlAt(path, SIGNED_IN);
    expect(out).toContain(TO_PICK_A_TEAM);
    expect(out).not.toContain(HOME_LIVE.teamName);
    expect(server.asked).toEqual([REGION_SEASON]);
  });

  test("with a team, it shows; Home, Points and Live, which read the server, wait for his own", async () => {
    server.hasTeam = true;
    const out = await htmlAt(path, SIGNED_IN);
    if (path === PATHS.home || path.startsWith(PATHS.points) || path === PATHS.live) return expectLoading(out);
    expect(out).toContain(HOME_LIVE.teamName);
    expect(out).not.toContain("data-sent-to");
  });

  test("until sign-in is known, it shows the loading bars, not the made-up team (plate.md, States)", async () => {
    expectLoading(await htmlAt(path));
  });

  test("signed in, until the server says whether he has a team, it shows the loading bars", async () => {
    expectLoading(await htmlAt(path, SIGNED_IN));
  });

  test("with no server, it shows the made-up season", async () => {
    vi.stubEnv("VITE_CONVEX_URL", "");
    expect(await htmlAt(path)).toContain(HOME_LIVE.teamName);
  });
});

test("a visitor on Home sees the landing page, never a made-up team, and the server isn't asked for his (spec/09, Picking as a guest)", async () => {
  await LandingScreen.preload?.();
  const out = await htmlAt(PATHS.home, { ...NO_SIGN_IN, signedOut: true });
  expect(out).toContain("Run your own LCK team");
  expect(out).not.toContain("data-sent-to");
  expect(out).not.toContain('class="home');
  expect(server.asked).not.toContain("skip");
});
