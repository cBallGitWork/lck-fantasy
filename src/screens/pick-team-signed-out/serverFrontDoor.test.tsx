// @vitest-environment node
// The front door on a deployment, with a squad kept in this browser: against the server's list
// (spec/09, Picking as a guest) and on log-in (spec/09, Signing in again).
import { getFunctionName, type FunctionReference } from "convex/server";
import type { EffectCallback } from "react";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { PATHS } from "../../paths";
import { NO_SIGN_IN, SignInProvider, teamFull } from "../../parts";
import { expectInOrder, htmlOn, plain, routerAt } from "../../testing/render";
import { keptStorage, stubStorage } from "../../testing/storage";
import { COMPETITION_ID, NAME_MAX, PLAYERS, RULES } from "./fixtures";
import { GUEST_SQUAD_KEY, keepGuestSquad, readGuestSquad } from "./guestSquad";
import { FrontDoorScreen } from "./index";
import { autoFilled, EMPTY_SQUAD, pickOf, stillListed, type GuestPlayer } from "./pick";
import { WORDS } from "./words";

const server = vi.hoisted(() => ({ frontDoor: undefined as unknown, hasTeam: undefined as boolean | undefined }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    return getFunctionName(query).endsWith(":hasTeam") ? server.hasTeam : server.frontDoor;
  },
  useMutation: () => async () => null,
}));

// A static render never runs an effect, so each is held for `afterRender` to run, as the browser does.
const effects = vi.hoisted(() => [] as EffectCallback[]);
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useEffect: (effect: EffectCallback) => void effects.push(effect),
}));
const afterRender = () => effects.splice(0).forEach((effect) => effect());

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());

/** What `frontDoor` answers with these players listed. */
const reads = (players: readonly GuestPlayer[]) => ({
  split: "Split 1",
  gameweek: 4,
  deadline: Date.UTC(2027, 0, 20, 7, 45),
  rules: RULES,
  nameMax: NAME_MAX,
  picks: players.map((p) => ({ ...pickOf(p), won: p.priceWon, name: p.name })),
  teams: [],
});

/** A whole squad Save team takes, and the browser that kept it. */
const FULL = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, () => 0.5);
let browser: Storage;

beforeEach(() => {
  effects.length = 0;
  browser = keptStorage() as Storage;
  stubStorage(browser);
  keepGuestSquad(browser, COMPETITION_ID, FULL);
  server.frontDoor = reads(PLAYERS);
  server.hasTeam = undefined;
});

/** The front door as this browser opens it, and where it has sent the visitor once its effects have run. */
function open(signedIn = false) {
  const router = routerAt(PATHS.createTeam);
  const navigate = vi.spyOn(router, "navigate").mockResolvedValue();
  const markup = htmlOn(
    router,
    <SignInProvider value={{ ...NO_SIGN_IN, signedIn }}>
      <FrontDoorScreen />
    </SignInProvider>,
  );
  return { markup, navigate };
}

const SAVE_OFF = new RegExp(`disabled="">${WORDS.save}`);

describe("a kept squad against the server's list (spec/09, Picking as a guest; #695)", () => {
  test("everyone still listed: all nine come back, and Save team is on", () => {
    const { markup } = open();
    expect(plain(markup)).toContain("Picked 9 / 9");
    expect(markup).not.toMatch(SAVE_OFF);
  });

  test("AC-824: a player who has left comes back as an empty slot, the rest kept, and Save team is off until it is filled", () => {
    const gone = FULL.starters.find((s) => s.slot === "mid")!.pick;
    server.frontDoor = reads(PLAYERS.filter((p) => pickOf(p).id !== gone.id));
    const { markup } = open();
    expectInOrder(plain(markup), ["Picked 8 / 9", "1 to pick"]);
    expect(markup).toMatch(SAVE_OFF);
    expect(markup).not.toMatch(new RegExp(`disabled="">${WORDS.autoFill}`));
  });

  test("a kept player who has changed team counts for his team now, so Save team sends what the server lists", () => {
    const mid = FULL.starters.find((s) => s.slot === "mid")!.pick;
    const moved = PLAYERS.map((p) => (pickOf(p).id === mid.id ? { ...p, team: "NEW" } : p));
    expect(stillListed(FULL, moved).starters.find((s) => s.slot === "mid")!.pick).toEqual({ ...mid, teamId: "NEW" });
    expect(stillListed(FULL, moved).bench).toEqual(FULL.bench);
  });

  // spec/01, The coach: he is kept even over the cap, and the next confirm is refused until it is back within it.
  describe("kept players who have moved to one team put it over the cap", () => {
    const cap = RULES.squad.teamCap!;
    const movers = new Set(FULL.starters.filter((s) => s.slot !== "coach").slice(0, cap + 1).map((s) => s.pick.id));
    const moved = PLAYERS.map((p) => (movers.has(pickOf(p).id) ? { ...p, team: "NEW" } : p));

    test("Save team is off, saying why, as the server would refuse it", () => {
      server.frontDoor = reads(moved);
      const { markup } = open();
      expectInOrder(plain(markup), ["Picked 9 / 9", `Team cap NEW ${cap + 1} / ${cap}`, teamFull(cap, "NEW")]);
      expect(markup).toMatch(SAVE_OFF);
    });

    test("Auto-fill leaves the squad as it was, never whole and over the cap", () => {
      const short = stillListed({ ...FULL, bench: [] }, moved);
      expect(autoFilled(short, moved, RULES, () => 0.5)).toEqual(short);
    });
  });

  test("while the players load, nobody is taken for gone: the kept squad stays whole", () => {
    server.frontDoor = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
    afterRender();
    expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: FULL });
  });
});

describe("logging in with a guest squad kept (spec/09, Signing in again)", () => {
  test("AC-053: an account that has a team goes to Pick Team; the guest squad is dropped", () => {
    server.hasTeam = true;
    const { navigate } = open(true);
    afterRender();
    expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: PATHS.pickTeam }));
  });

  test("AC-054: an account with no team stays, keeping the guest squad to save on sign-up", () => {
    server.hasTeam = false;
    const { markup, navigate } = open(true);
    afterRender();
    expect(plain(markup)).toContain("Picked 9 / 9");
    expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: FULL });
    expect(navigate).not.toHaveBeenCalled();
  });
});
