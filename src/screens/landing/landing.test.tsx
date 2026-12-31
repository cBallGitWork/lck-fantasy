// @vitest-environment node
// The landing page (spec/09, Picking as a guest; docs/design/approved/landing/): its example, its words, and on a
// deployment who sees it, its deadline and the break between two splits.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { MS_PER_DAY } from "../../../shared/time";
import { SEASON_DATA } from "../../../shared/region";
import { LandingScreen } from "../../app/router";
import { browserZone, countdownText, momentIn, NO_SIGN_IN, sum, type SignIn } from "../../parts";
import { PATHS } from "../../paths";
import { DAY_AND_THREE_HOURS, expectDaysIn, expectInOrder, html, htmlAt, plain } from "../../testing/render";
import { exampleOf } from "../../fixtures/exampleWeek";
import { Landing } from "./Landing";
import { SHUT_LINE } from "../pick-team-signed-out/words";
import { INVITE_KEY } from "../pick-team-signed-out/guestSquad";
import { keptStorage, stubStorage } from "../../testing/storage";
import { WORDS } from "./words";

const server = vi.hoisted(() => ({ frontDoor: undefined as unknown, shut: undefined as unknown, between: null as unknown }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    return name.endsWith(":betweenSplits") ? server.between : name.endsWith(":hasTeam") ? false : name.endsWith(":frontDoor") ? server.frontDoor : name.endsWith(":signUpShut") ? server.shut : undefined;
  },
  useQueries: () => ({}),
  useMutation: () => async () => null,
}));
// A static render never moves on, so where the page sends him is drawn instead.
vi.mock("@tanstack/react-router", async (actual) => ({
  ...(await actual<typeof import("@tanstack/react-router")>()),
  Navigate: ({ to }: { to: string }) => <i data-sent-to={to} />,
}));

// Its script is fetched when a visitor opens the site, so a static render needs it first.
beforeAll(async () => {
  await LandingScreen.preload?.();
});

const VISITOR: SignIn = { ...NO_SIGN_IN, signedOut: true };
const FRONT_DOOR_LINK = /<a[^>]*href="[^"]*\/create-team"[^>]*>Pick your squad ›<\/a>/g;
const page = async (state: string) => {
  const markup = await htmlAt(`/?state=${state}`);
  return { markup, shown: plain(markup) };
};

describe.each(["lck", "lec"] as const)("the %s's example", (region) => {
  const { week, bench, captain, league } = exampleOf(region);

  test("is a squad of nine the rules allow, one starter a slot", () => {
    const nine = [...week, ...bench];
    const { starterSlots, benchSize, teamCap } = SEASON_DATA.settings.squad;
    expect(new Set(week.map(({ slot }) => slot)).size).toBe(sum(Object.values(starterSlots)));
    expect(bench).toHaveLength(benchSize);
    // The step's words say nine, so a squad of another size fails here.
    expect(WORDS.squad).toBe("Pick a squad of nine");
    expect(new Set(nine.map(({ name }) => name)).size).toBe(9);
    for (const { team } of nine) expect(nine.filter((player) => player.team === team).length, team).toBeLessThanOrEqual(teamCap);
  });

  test("adds up: the Captain's best games, then his multiplier, are his points on the Rift", () => {
    for (const { games, points } of captain.series) expect(sum(games.filter(({ counted }) => counted).map((game) => game.points))).toBe(points);
    expect(sum(captain.series.map(({ points }) => points))).toBe(captain.own);
    expect(captain.points).toBe({ lck: 33, lec: 34 }[region]);
    expect(week.find((starter) => starter.captain)?.points).toBe(captain.points);
  });

  test("lists its league from the most points down, one team yours", () => {
    expect(league.map(({ points }) => points)).toEqual(league.map(({ points }) => points).sort((a, b) => b - a));
    expect(league.filter(({ yours }) => yours)).toHaveLength(1);
  });
});

test("it says what Flol is, then the four steps in order, with the key to the front door at the top and the foot", async () => {
  const { markup, shown } = await page("visitor");
  expect(markup).toContain('<h1 class="landing__title">Run your own LCK team</h1>');
  expectInOrder(shown, ["Pick your squad ›", WORDS.start, WORDS.squad, WORDS.starters, WORDS.points, WORDS.friends, "Full rules ›", WORDS.nextDeadline, "Pick your squad ›"]);
  expect(markup.match(FRONT_DOOR_LINK)).toHaveLength(2);
  expect(shown).toContain("Captain 22 × 1.5");
  expect(markup).toContain("landing__game--dropped");
});

test("a dropped game is said, not only greyed, and never struck out (plate.md, Rules 29; Craig, 31 Dec 2026)", async () => {
  const { markup, shown } = await page("visitor");
  expect(shown).toContain("G2 2 dropped");
  expect(markup).not.toMatch(/<s[ >]/);
});

test("a deadline 27 hours away reads with its days (#548)", () => {
  expectDaysIn(html(<Landing deadline={{ local: "Wed 7:45am", countdown: countdownText(DAY_AND_THREE_HOURS) }} between={null} shut={null} inviteOnly={false} onLogIn={() => {}} />));
});

test("between the splits it says when picking opens and the next split's first deadline, with no key", async () => {
  const { markup, shown } = await page("visitor-break");
  expectInOrder(shown, ["Split 1 is over", "Picking opens", "7 Jul 8:45am", "LCK 2027 Split 2", "First deadline 21 Jul 8:45am"]);
  expect(markup).not.toMatch(FRONT_DOOR_LINK);
  expect(shown).not.toContain(WORDS.nextDeadline);
});

test("with no dates out it says only that the split is over, and has no foot strip", async () => {
  const { markup, shown } = await page("visitor-break-no-dates");
  expect(shown).toContain("Split 1 is over");
  expect(shown).not.toContain("Picking opens");
  expect(markup).not.toContain("landing__foot");
});

describe("on a deployment", () => {
  const NOW = Date.UTC(2027, 0, 20);
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    vi.stubEnv("VITE_CONVEX_URL", "https://flol.example");
    server.frontDoor = undefined;
    server.shut = undefined;
    server.between = null;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  test("a visitor sees it before the server answers, with no made-up deadline", async () => {
    const shown = plain(await htmlAt(PATHS.home, VISITOR));
    expect(shown).toContain("Run your own LCK team");
    expect(shown).not.toContain(WORDS.nextDeadline);
  });

  test("its deadline is the server's, in the visitor's own time", async () => {
    const deadline = NOW + 2 * MS_PER_DAY;
    server.frontDoor = { simNow: null, split: 1, gameweek: 2, deadline, teams: [] };
    expectInOrder(plain(await htmlAt(PATHS.home, VISITOR)), [WORDS.nextDeadline, momentIn(deadline, browserZone()), "2d"]);
  });

  // #1224: a three-split season with only split 1 stored, its last deadline passed and that week not final, so no break yet.
  test("with nothing to pick for, Pick your squad goes and sign-up is shut in its place; never while a read loads", async () => {
    server.frontDoor = null;
    server.shut = "weeks";
    const markup = await htmlAt(PATHS.home, VISITOR);
    const shown = plain(markup);
    expect(markup.match(FRONT_DOOR_LINK)).toBeNull();
    expect(markup).not.toContain("landing__foot");
    expectInOrder(shown, [WORDS.shut, SHUT_LINE.weeks]);
    expect(shown).not.toMatch(/next season|Join any week/);
    server.shut = undefined;
    expect((await htmlAt(PATHS.home, VISITOR)).match(FRONT_DOOR_LINK)).toHaveLength(2);
    server.frontDoor = undefined;
    server.shut = "weeks";
    expect((await htmlAt(PATHS.home, VISITOR)).match(FRONT_DOOR_LINK)).toHaveLength(2);
  });

  describe("while sign-up is by invite only, as in January's closed tests (spec/09; #1352)", () => {
    const OPENS = "Opens in spring";
    beforeEach(() => {
      server.frontDoor = { simNow: null, split: 1, gameweek: 2, deadline: NOW + 2 * MS_PER_DAY, teams: [], inviteOnly: true };
      server.shut = null;
    });

    test("a visitor with no invite sees Opens in spring in the key's place, with Log in still there and no foot strip", async () => {
      const markup = await htmlAt(PATHS.home, VISITOR);
      const shown = plain(markup);
      expect(markup.match(FRONT_DOOR_LINK)).toBeNull();
      expect(markup).toContain(`landing__over">${OPENS}</b>`);
      expect(markup).not.toContain("landing__foot");
      expect(shown).toContain("Log in");
      expect(shown).not.toContain(WORDS.start);
    });

    test("a visitor who has opened an invite link keeps the key to picking", async () => {
      stubStorage(keptStorage({ [INVITE_KEY]: "GANK-4TQ1" }));
      const markup = await htmlAt(PATHS.home, VISITOR);
      expect(markup.match(FRONT_DOOR_LINK)).toHaveLength(2);
      expect(plain(markup)).not.toContain(OPENS);
    });

    test("once the test is over the break shows, and once sign-up opens to all the key is back", async () => {
      server.frontDoor = null;
      server.between = { split: 1, name: "LCK Cup", gameweek: 11, next: null, teams: [], simNow: null };
      const shown = plain(await htmlAt(PATHS.home, VISITOR));
      expect(shown).toContain("LCK Cup is over");
      expect(shown).not.toContain(OPENS);
      server.between = null;
      server.frontDoor = { simNow: null, split: 2, gameweek: 12, deadline: NOW + 2 * MS_PER_DAY, teams: [], inviteOnly: false };
      const markup = await htmlAt(PATHS.home, VISITOR);
      expect(markup.match(FRONT_DOOR_LINK)).toHaveLength(2);
      expect(plain(markup)).not.toContain(OPENS);
    });
  });

  test("a visitor who opens the front door between the splits is sent back to it; a signed-in manager with no team isn't", async () => {
    server.frontDoor = null;
    server.between = { split: 1, name: "Split 1", gameweek: 11, next: null, teams: [], simNow: null };
    expect(await htmlAt(PATHS.createTeam, VISITOR)).toContain(`data-sent-to="${PATHS.home}"`);
    expect(await htmlAt(PATHS.createTeam, { ...NO_SIGN_IN, signedIn: true })).not.toContain("data-sent-to");
  });
});
