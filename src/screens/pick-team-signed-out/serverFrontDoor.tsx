// The front door on a deployment, for the serverFrontDoor*.test.tsx files: the server's reads and writes
// mocked, a squad kept in this browser, and `open` to render the page. Import it first in a test file,
// before anything that loads React or convex/react, so its mocks are in place.
import { getFunctionName, type FunctionReference } from "convex/server";
import type { EffectCallback } from "react";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { PATHS } from "../../paths";
import { NO_SIGN_IN, SignInProvider } from "../../parts";
import { htmlOn, routerAt } from "../../testing/render";
import { keptStorage, stubStorage } from "../../testing/storage";
import { SCHEDULE, WEEK } from "../../testing/serverWeek";
import { COMPETITION_ID, NAME_MAX, PLAYERS, RULES } from "./fixtures";
import type { FrontDoorProps } from "./FrontDoor";
import { keepGuestSquad } from "./guestSquad";
import { FrontDoorScreen } from "./index";
import { autoFilled, EMPTY_SQUAD, pickOf, type GuestPlayer } from "./pick";
import { WORDS } from "./words";

// The mocks below read these only once the page renders, so they need no `vi.hoisted`, which can't be exported.
export const server = { joining: null as unknown, frontDoor: undefined as unknown, shut: null as unknown, between: null as unknown, week: null as unknown, schedule: undefined as unknown, stats: null as unknown, hasTeam: undefined as boolean | undefined, plays: false as boolean | undefined, save: vi.fn(), saveSecond: vi.fn(), saveSplit: vi.fn() };
const MUTATIONS = { saveSplitTeam: () => server.saveSplit, saveSecondTeam: () => server.saveSecond };
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    const answers: Record<string, unknown> = { linkedLeague: server.joining, hasTeam: server.hasTeam, playsAnotherRegion: server.plays, betweenSplits: server.between, signUpShut: server.shut, myWeek: server.week, weekSchedule: server.schedule, seasonStats: server.stats };
    const answer = Object.entries(answers).find(([read]) => name.endsWith(`:${read}`));
    return answer ? answer[1] : server.frontDoor;
  },
  useMutation: (mutation: FunctionReference<"mutation">) => {
    const name = getFunctionName(mutation);
    const found = Object.entries(MUTATIONS).find(([write]) => name.endsWith(`:${write}`));
    return found ? found[1]() : server.save;
  },
}));

/** What the page last gave the front door, so a test can press Save team. */
export const door = { props: undefined as FrontDoorProps | undefined };
vi.mock("./FrontDoor", async (actual) => {
  const real = await actual<typeof import("./FrontDoor")>();
  return {
    ...real,
    FrontDoor: (props: FrontDoorProps) => {
      door.props = props;
      return real.FrontDoor(props);
    },
  };
});

/** A static render never runs an effect, so each is held for `afterRender` to run, as the browser does. */
export const effects: EffectCallback[] = [];
vi.mock("react", async (actual) => ({
  ...(await actual<typeof import("react")>()),
  useEffect: (effect: EffectCallback) => void effects.push(effect),
}));
export const afterRender = () => effects.splice(0).forEach((effect) => effect());

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());

/** What `frontDoor` answers with these players listed. */
export const reads = (players: readonly GuestPlayer[]) => ({
  simNow: null as number | null,
  split: "Split 1",
  gameweek: 4,
  deadline: Date.UTC(2027, 0, 20, 7, 45),
  opensAt: null as number | null,
  rules: RULES,
  nameMax: NAME_MAX,
  picks: players.map((p) => ({ ...pickOf(p), won: p.priceWon, name: p.name })),
  teams: [],
});

/** A whole squad Save team takes, and the browser that kept it. */
export const FULL = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, () => 0.5);
export let browser: Storage;

beforeEach(() => {
  effects.length = 0;
  browser = keptStorage() as Storage;
  stubStorage(browser);
  keepGuestSquad(browser, COMPETITION_ID, FULL);
  server.frontDoor = reads(PLAYERS);
  server.schedule = SCHEDULE;
  server.hasTeam = undefined;
  server.joining = null;
  server.plays = false;
  server.saveSecond.mockReset().mockResolvedValue(null);
  server.between = null;
  server.shut = null;
  server.stats = null;
  server.week = WEEK;
  server.saveSplit.mockReset().mockResolvedValue({ bank: 0, captain: "Faker" });
  server.save.mockReset().mockResolvedValue(null);
});

/** The front door as this browser opens it, and where it has sent the visitor once its effects have run. */
export function open(signedIn = false, router = routerAt(PATHS.createTeam), backFromSignIn = false) {
  const navigate = vi.spyOn(router, "navigate").mockResolvedValue();
  const markup = htmlOn(
    router,
    <SignInProvider value={{ ...NO_SIGN_IN, signedIn, backFromSignIn }}>
      <FrontDoorScreen />
    </SignInProvider>,
  );
  return { markup, navigate };
}

export const SAVE_OFF = new RegExp(`disabled="">${WORDS.save}`);

/** A new split's first week: every team wiped, transfers unlimited (spec/03). */
export const ANEW = { ...WEEK, gameweek: 12, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, unlimited: true, opensSplit: true } };

/** Save team's full sign-up sheet, answered. */
export const saveSignUp = () => door.props!.onSave({ squad: FULL, answers: { teamName: "Baron Steal FC", favouriteTeam: "t1", country: "United Kingdom", ticked: true } });
