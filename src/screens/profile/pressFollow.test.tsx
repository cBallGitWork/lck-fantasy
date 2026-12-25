// @vitest-environment node
// Follow pressed on a real manager's page (spec/14): the server's own call, one at a time.
import { getFunctionName, type FunctionReference } from "convex/server";
import { beforeEach, expect, test, vi } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { FollowState as ServerFollow } from "../../../convex/following/page";
import type { ManagerProfile } from "../../../convex/profile/page";
import { NO_SIGN_IN, SignInProvider } from "../../parts";
import { PATHS } from "../../paths";
import { html } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { ProfilePage } from "./ProfilePage";
import { ServerProfile } from "./ServerProfile";

const PROFILE: ManagerProfile = { entry: "e1" as Id<"entries">, team: "Baron Nashers", country: "KR", leagues: [], weeks: [], transfers: [], buffsLeft: [], pastSeasons: [] };
const server = vi.hoisted(() => ({ follow: null as unknown, called: [] as string[], went: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    return name.endsWith(":managerProfile") ? PROFILE : name.endsWith(":followState") ? server.follow : [];
  },
  useQueries: () => ({}),
  useMutation: (mutation: FunctionReference<"mutation">) => async ({ entry }: { entry: string }) => {
    server.called.push(`${getFunctionName(mutation).split(":")[1]} ${entry}`);
    return null;
  },
}));
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  useNavigate: () => (go: unknown) => server.went.push(go),
}));
beforeEach(() => Object.assign(server, { called: [], went: [] }));

/** The key pressed `times` on a page whose key reads `follow`; null for one signed in with no team. */
function press(follow: ServerFollow | null, next: "requested" | "follow", times = 1) {
  server.follow = follow;
  const step: Step = (page) => given(page, ProfilePage).onFollow(next);
  html(
    <SignInProvider value={{ ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" }}>
      <Stepped draw={() => ServerProfile({ managerId: "e1", asked: NaN })} steps={Array<Step>(times).fill(step)} />
    </SignInProvider>,
  );
  return server.called;
}

test("Follow asks; Requested and Following stop, with no confirm", () => {
  expect(press("follow", "requested")).toEqual(["askToFollow e1"]);
  server.called = [];
  expect(press("requested", "follow")).toEqual(["stopFollowing e1"]);
  server.called = [];
  expect(press("following", "follow")).toEqual(["stopFollowing e1"]);
});

test("pressed three times fast, one request is sent", () => {
  expect(press("follow", "requested", 3)).toEqual(["askToFollow e1"]);
});

test("signed in with no team, Follow goes to pick one and asks nothing", () => {
  expect(press(null, "requested")).toEqual([]);
  expect(server.went).toEqual([{ to: PATHS.createTeam }]);
});
