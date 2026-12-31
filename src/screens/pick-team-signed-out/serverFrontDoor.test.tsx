// @vitest-environment node
// The front door on a deployment, with a squad kept in this browser: against the server's list
// (spec/09, Picking as a guest), on log-in (spec/09, Signing in again) and with an invite (spec/10, The road to launch).
import { getFunctionName, type FunctionReference } from "convex/server";
import { ConvexError } from "convex/values";
import type { EffectCallback } from "react";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { PATHS } from "../../paths";
import { browserZone, momentIn, NO_SIGN_IN, SignInProvider, teamFull } from "../../parts";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../../shared/time";
import { expectInOrder, htmlAt, htmlOn, noop, plain, routerAt } from "../../testing/render";
import { denyStorage, keptStorage, stubStorage } from "../../testing/storage";
import { SCHEDULE, STATS, WEEK } from "../../testing/serverWeek";
import { COMPETITION_ID, NAME_MAX, PLAYERS, RULES } from "./fixtures";
import type { FrontDoorProps } from "./FrontDoor";
import { forgetInviteCode, GUEST_SQUAD_KEY, GUEST_TEAM_KEY, INVITE_KEY, isSigningUp, keepGuestSquad, keepGuestTeam, keepInviteCode, readGuestSquad } from "./guestSquad";
import { FrontDoorScreen } from "./index";
import { autoFilled, EMPTY_SQUAD, pickOf, removeAt, stillListed, unpicked, type GuestPlayer } from "./pick";
import { overAtToday, SAVE_REFUSED, SHUT_LINE, WORDS } from "./words";
import { REGION, REGION_SEASON } from "../../../shared/region";

const server = vi.hoisted(() => ({ frontDoor: undefined as unknown, shut: null as unknown, between: null as unknown, week: null as unknown, schedule: undefined as unknown, stats: null as unknown, hasTeam: undefined as boolean | undefined, plays: false as boolean | undefined, save: vi.fn(), saveSecond: vi.fn(), saveSplit: vi.fn() }));
const MUTATIONS = { saveSplitTeam: () => server.saveSplit, saveSecondTeam: () => server.saveSecond };
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    const answers: Record<string, unknown> = { hasTeam: server.hasTeam, playsAnotherRegion: server.plays, betweenSplits: server.between, signUpShut: server.shut, myWeek: server.week, weekSchedule: server.schedule, seasonStats: server.stats };
    const answer = Object.entries(answers).find(([read]) => name.endsWith(`:${read}`));
    return answer ? answer[1] : server.frontDoor;
  },
  useMutation: (mutation: FunctionReference<"mutation">) => {
    const name = getFunctionName(mutation);
    const found = Object.entries(MUTATIONS).find(([write]) => name.endsWith(`:${write}`));
    return found ? found[1]() : server.save;
  },
}));

// What the page last gave the front door, so a test can press Save team.
const door = vi.hoisted(() => ({ props: undefined as FrontDoorProps | undefined }));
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
const FULL = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, () => 0.5);
let browser: Storage;

beforeEach(() => {
  effects.length = 0;
  browser = keptStorage() as Storage;
  stubStorage(browser);
  keepGuestSquad(browser, COMPETITION_ID, FULL);
  server.frontDoor = reads(PLAYERS);
  server.schedule = SCHEDULE;
  server.hasTeam = undefined;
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
function open(signedIn = false, router = routerAt(PATHS.createTeam), backFromSignIn = false) {
  const navigate = vi.spyOn(router, "navigate").mockResolvedValue();
  const markup = htmlOn(
    router,
    <SignInProvider value={{ ...NO_SIGN_IN, signedIn, backFromSignIn }}>
      <FrontDoorScreen />
    </SignInProvider>,
  );
  return { markup, navigate };
}

const SAVE_OFF = new RegExp(`disabled="">${WORDS.save}`);

// Spec/09, Picking as a guest (Craig, 30 Dec 2026): by invite only, nobody builds a squad only to be turned away.
describe("while sign-up is by invite only", () => {
  beforeEach(() => {
    server.frontDoor = { ...reads(PLAYERS), inviteOnly: true };
    server.hasTeam = false;
  });

  test("signed in with no invite, the page says Opens in spring, with nobody to pick", () => {
    const out = plain(open(true).markup);
    expectInOrder(out, ["Pick your squad", "Sign-up is shut", "Opens in spring"]);
    expect(out).not.toContain("Auto-fill");
  });

  test("signed out with no invite, there is nobody to pick either", () => {
    expect(plain(open().markup)).not.toContain("Auto-fill");
  });

  test("an invite kept in this browser opens it, and so does a team in the other region", () => {
    keepInviteCode(browser, "FLOL-1234");
    expect(plain(open(true).markup)).toContain("Auto-fill");
    forgetInviteCode(browser);
    server.plays = true;
    expect(plain(open(true).markup)).toContain("Auto-fill");
  });
});

// Spec/03 (Craig, 24 and 25 Dec 2026): a new split wipes every team, and its manager picks the next one here, as at sign-up.
describe("a new split's team", () => {
  const ANEW = { ...WEEK, gameweek: 12, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, unlimited: true, opensSplit: true } };
  beforeEach(() => {
    server.hasTeam = true;
    server.week = ANEW;
  });

  test("a manager with none is kept here, under his own team name, and not asked to sign up or in again", () => {
    const { markup, navigate } = open(true);
    afterRender();
    expect(navigate).not.toHaveBeenCalled();
    const out = plain(markup);
    expectInOrder(out, ["Sam's Nine", "Pick your squad", "Picked", "Auto-fill"]);
    expect(out).not.toMatch(/Your team|Log in/);
  });

  test("Save team sends his nine for that week, and forgets the kept squad", async () => {
    open(true);
    expect(await door.props!.newTeam!.onSave(FULL)).toEqual({ saved: true });
    expect(server.saveSplit).toHaveBeenCalledWith(expect.objectContaining({ gameweek: 12, squad: FULL }));
    expect(server.save).not.toHaveBeenCalled();
    expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
  });

  test("a refusal says why, and the squad stays kept", async () => {
    server.saveSplit.mockRejectedValue(new ConvexError({ rule: "overBudget", bank: -300_000 }));
    open(true);
    expect(await door.props!.newTeam!.onSave(FULL)).toEqual({ refused: overAtToday("₩0.3m") });
    expect(browser.getItem(GUEST_SQUAD_KEY)).not.toBeNull();
  });

  test("still his to pick in the hour after a missed deadline, but not while the break's transfers are shut", () => {
    const opensAt = Date.UTC(2027, 6, 7);
    server.week = { ...ANEW, transfers: { ...ANEW.transfers, opensAt, opensSplit: false } };
    expect(plain(open(true).markup)).toContain("Auto-fill");
    server.week = { ...ANEW, transfers: { ...ANEW.transfers, opensAt } };
    effects.length = 0;
    const { navigate } = open(true);
    afterRender();
    expect(navigate).toHaveBeenCalledWith({ to: PATHS.pickTeam });
  });

  test("the budget is the front door's, its stage's raise already in it, never added twice; none with the budget off", () => {
    server.week = { ...ANEW, rules: { ...ANEW.rules, raise: 2_000_000 } };
    open(true);
    expect(door.props!.rules.budget).toBe(RULES.budget);
    server.week = { ...ANEW, rules: { ...ANEW.rules, raise: null } };
    open(true);
    expect(door.props!.rules.budget).toBeNull();
  });
});

// Spec/09: between the splits nobody can pick a team or make an account (approved/between-splits/, The front door).
describe("between the splits", () => {
  const OPENS = Date.UTC(2027, 6, 7, 7, 45);
  const BETWEEN = { simNow: OPENS - 9 * MS_PER_DAY, split: 1, name: "Split 1", gameweek: 11, next: { split: 2, name: "Split 2", opensAt: OPENS, deadline: OPENS + 14 * MS_PER_DAY }, teams: [{ id: "t1", code: "T1" }, { id: "gen", code: "GEN" }] };

  test("it says when picking opens, and offers nothing to pick or save", () => {
    server.between = BETWEEN;
    const { markup } = open();
    expectInOrder(plain(markup), ["Split 1 is over", "Picking opens", momentIn(OPENS, browserZone(), { date: true, dayName: false }), "9d", "Your team", "T1", "GEN", "LCK 2027 Split 2", "First deadline", "Squad", "Bench"]);
    expect(plain(markup)).not.toMatch(/Pick your squad|Auto-fill|Save team|Transfers open/);
    expect(markup.match(/squad-table__row--shut/g)).toHaveLength(9);
  });

  // Craig, 29 Dec 2026 (#1061): in a split's last days the next split's first week is the one open, but its picking isn't.
  test("before the break, in a split's last days, sign-up is shut till the next split's picking opens", () => {
    server.frontDoor = { ...reads(PLAYERS), opensAt: OPENS };
    const out = plain(open().markup);
    expectInOrder(out, ["Sign-up is shut", `Picking opens ${momentIn(OPENS, browserZone(), { date: true, dayName: false })}`]);
    expect(out).not.toMatch(/Auto-fill|Save team|before the next season/);
  });

  // #1224: a three-split season with only split 1 stored, its last deadline passed and that week not final, so no break yet.
  test("with every stored deadline passed and more weeks to come, sign-up is shut till they are out, not till next season", () => {
    server.frontDoor = null;
    server.shut = "weeks";
    const out = plain(open().markup);
    expectInOrder(out, ["Sign-up is shut", SHUT_LINE.weeks]);
    expect(out).not.toMatch(/next season|Auto-fill|Save team/);
    server.shut = "season";
    expectInOrder(plain(open().markup), ["Sign-up is shut", SHUT_LINE.season]);
    server.shut = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
  });

  // #1212: the page left open as picking opens, its reads all from before then, turns by its own clock, not on a reload.
  const openAt = (now: number, signedIn: boolean) => {
    server.between = { ...BETWEEN, simNow: now };
    server.frontDoor = { ...reads(PLAYERS), simNow: now, opensAt: OPENS };
    effects.length = 0;
    const opened = open(signedIn);
    afterRender();
    return { out: plain(opened.markup), navigate: opened.navigate };
  };

  test("a newcomer signed in with no team gets the pitch and Save team as picking opens; a minute earlier, still shut", () => {
    server.hasTeam = false;
    expect(openAt(OPENS, true).out).toContain("Save team");
    expect(openAt(OPENS, true).out).not.toContain("Sign-up is shut");
    expect(openAt(OPENS - MS_PER_MINUTE, true).out).not.toContain("Save team");
  });

  test("a manager whose team the split wiped is kept here to pick its new one as transfers open; a minute earlier, sent to Pick Team's break", () => {
    server.hasTeam = true;
    server.week = { ...WEEK, gameweek: 12, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: OPENS, opensSplit: true } };
    const opened = openAt(OPENS, true);
    expect(opened.navigate).not.toHaveBeenCalled();
    expectInOrder(opened.out, ["Pick your squad", "Auto-fill"]);
    const before = openAt(OPENS - MS_PER_MINUTE, true);
    expect(before.navigate).toHaveBeenCalledWith({ to: PATHS.pickTeam });
    expect(before.out).not.toContain("Auto-fill");
  });

  test("it works with no dates out, when there is nobody on sale to read", () => {
    server.between = { ...BETWEEN, next: null };
    server.frontDoor = null;
    const out = plain(open().markup);
    expectInOrder(out, ["Split 1 is over", "LCK 2027", "Your team", "T1"]);
    expect(out).not.toMatch(/Picking opens|First deadline/);
  });

  test("the team chosen is kept in the browser for sign-up, and marked when the page opens again", () => {
    server.between = BETWEEN;
    keepGuestTeam(browser, "gen");
    expect(open().markup).toMatch(/aria-pressed="true"[^>]*>(?:(?!<button).)*GEN/);
  });
});

// A tester on the old page (24 Dec 2026): a deadline with no date or countdown.
describe("the head's deadline on the server", () => {
  const LEFT = (9 * 60 + 45) * MS_PER_MINUTE;

  test("it shows the deadline's day and time, and counts down by the sim's clock on the sim", () => {
    const read = reads(PLAYERS);
    server.frontDoor = { ...read, simNow: read.deadline - LEFT };
    const { markup } = open();
    expectInOrder(plain(markup), ["Pick your squad", "Split 1 Week 4", "Deadline", momentIn(read.deadline, browserZone()), "9h 45m"]);
    expect(momentIn(read.deadline, "Europe/London")).toBe("Wed 7:45am");
  });

  test("on the real site it counts down by the real time", () => {
    const read = reads(PLAYERS);
    const clock = vi.spyOn(Date, "now").mockReturnValue(read.deadline - LEFT - MS_PER_MINUTE);
    expect(plain(open().markup)).toContain("9h 46m");
    clock.mockRestore();
  });
});

describe("the week's series on the server (What binds 7 and 11)", () => {
  test("a team's opponents show with their days, in the order played, the same in the list and on a picked row", () => {
    keepGuestSquad(browser, COMPETITION_ID, EMPTY_SQUAD);
    expect(plain(open().markup)).toMatch(/T1 Faker[^+]*? Wed v KT · Sat v HLE/);
    const keria = PLAYERS.find((p) => p.name === "Keria")!;
    keepGuestSquad(browser, COMPETITION_ID, { starters: [{ slot: "support", pick: pickOf(keria) }], bench: [] });
    expectInOrder(plain(open().markup), ["T1 Keria", "Wed v KT", "Sat v HLE"]);
  });

  test("the page waits for them, so a row doesn't change as they come", () => {
    server.schedule = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
  });
});

describe("each one's season on the server (#678)", () => {
  test("the list shows Stats' points and Owned %, a dash where none, and sorts by Points", () => {
    keepGuestSquad(browser, COMPETITION_ID, EMPTY_SQUAD);
    server.stats = STATS;
    expectInOrder(plain(open().markup), ["Points", "T1 Faker ₩", "21 pts", "40% owned", "— — —"]);
  });

  test("the page waits for them, so the list's first sort is set from its points", () => {
    server.stats = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
  });
});

describe("the favourite team kept in this browser (spec/09, Signing up)", () => {
  const TEAMS = [{ id: "teams:1", code: "T1" }, { id: "teams:2", code: "GEN" }];

  test("picked at the front door, it is kept, and still chosen when a sign-in comes back", () => {
    server.frontDoor = { ...reads(PLAYERS), teams: TEAMS };
    keepGuestSquad(browser, COMPETITION_ID, EMPTY_SQUAD);
    expect(open().markup).not.toContain("pick-team-signed-out__team--on");
    door.props!.onFavourite!("teams:2");
    expect(browser.getItem(GUEST_TEAM_KEY)).toBe("teams:2");
    expect(open().markup).toMatch(/pick-team-signed-out__team--on" aria-pressed="true">.*?GEN</);
  });

  test("an account that has a team drops it with the guest squad", () => {
    browser.setItem(GUEST_TEAM_KEY, "teams:2");
    server.hasTeam = true;
    open(true);
    afterRender();
    expect(browser.getItem(GUEST_TEAM_KEY)).toBeNull();
  });
});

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
    expect(plain(markup)).toContain("Picked 8 / 9");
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
      expectInOrder(plain(markup), ["Picked 9 / 9", "Team cap", `NEW ${cap + 1} / ${cap}`, teamFull(cap, "NEW")]);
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

// #1203: Buy on a card opened from this page's list comes back here for anyone with no team to transfer him into.
describe("back from a card's Buy (spec/12, The player card, Buttons, by where it opened)", () => {
  const ANEW = { ...WEEK, gameweek: 12, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, unlimited: true, opensSplit: true } };
  const WHO = {
    "signed out": () => open(false, routerAt(at)),
    "signed in with no team": () => ((server.hasTeam = false), open(true, routerAt(at))),
    "owing a new split's nine": () => ((server.hasTeam = true), (server.week = ANEW), open(true, routerAt(at))),
  };
  let at = "";
  /** A row's own markup: his name's link to its `</li>`. */
  const rowOf = (markup: string, id: string) => markup.split("<li ").find((row) => row.includes(`href="/${id}?`))!;

  describe.each([
    { slot: "mid", role: "Mid", card: "player" },
    { slot: "coach", role: "Coach", card: "coach" },
  ] as const)("for a $card with his place empty", ({ slot, role, card }) => {
    const kept = removeAt(FULL, slot);
    const him = unpicked(kept, PLAYERS).find((p) => p.role === slot)!;
    const id = `${card}/${pickOf(him).id.toLowerCase()}`;
    beforeEach(() => {
      keepGuestSquad(browser, COMPETITION_ID, kept);
      at = `${PATHS.createTeam}?buy=${pickOf(him).id.toLowerCase()}`;
    });

    test.each(Object.keys(WHO) as (keyof typeof WHO)[])("%s: the list is on his role with his row framed, the kept squad untouched", (who) => {
      const { markup, navigate } = WHO[who]();
      afterRender();
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(markup).toMatch(new RegExp(`role-strip__cell--on" aria-pressed="true">(?:(?!</button>).)*</svg>${role}<`));
      expect(rowOf(markup, id)).toMatch(/^class="player-table__row player-table__row--shown"/);
      expect(markup.match(/player-table__row--shown/g)).toHaveLength(1);
      expect(plain(markup)).toContain("Picked 8 / 9");
      expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: kept });
    });
  });

  test("one already picked, or named by nobody, frames no row and leaves the list on every role", () => {
    const picked = PLAYERS.find((p) => !unpicked(FULL, PLAYERS).includes(p))!;
    for (const buying of [pickOf(picked).id.toLowerCase(), "nobody"]) {
      at = `${PATHS.createTeam}?buy=${buying}`;
      const { markup } = open(false, routerAt(at));
      expect(markup).not.toContain("player-table__row--shown");
      expect(markup).toMatch(/role-strip__cell--on" aria-pressed="true">All roles</);
    }
  });

  // #1286: a later card's ✕ steps back to this page's place in history, which must no longer hold the Buy.
  test("his Buy is used once: the address drops it in place, unscrolled, so a later card's ✕ comes back to no frame and every role", () => {
    const kept = removeAt(FULL, "mid");
    const him = unpicked(kept, PLAYERS).find((p) => p.role === "mid")!;
    keepGuestSquad(browser, COMPETITION_ID, kept);
    const { navigate } = open(false, routerAt(`${PATHS.createTeam}?buy=${pickOf(him).id.toLowerCase()}`));
    afterRender();
    expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: ".", replace: true, resetScroll: false }));
    const [{ search }] = navigate.mock.calls[0] as [{ search: (now: Record<string, unknown>) => Record<string, unknown> }];
    expect(search({ buy: "chovy", state: "part" })).toEqual({ state: "part" });
    // Back on the address it left, his place still empty.
    const { markup, navigate: again } = open(false, routerAt(PATHS.createTeam));
    afterRender();
    expect(again).not.toHaveBeenCalled();
    expect(markup).not.toContain("player-table__row--shown");
    expect(markup).toMatch(/role-strip__cell--on" aria-pressed="true">All roles</);
  });
});

// Craig, 28 Dec 2026: back from Google he had to press Save team again to name his team (spec/09, Signing up).
describe("AC-915: back from the sign-in Save team asked for", () => {
  const back = (signedIn = true) => open(signedIn, undefined, true);
  const STEP_TWO = [WORDS.yourTeam, "2 of 2", WORDS.teamName];
  let tab: Storage;
  beforeEach(() => {
    tab = keptStorage() as Storage;
    vi.stubGlobal("sessionStorage", tab);
    server.hasTeam = false;
    open();
    door.props!.onSigningUp!(true);
  });

  test("the page opens on naming the team, with the nine still picked", () => {
    const out = plain(back().markup);
    expect(out).toContain("Picked 9 / 9");
    expectInOrder(out, STEP_TWO);
  });

  test("closed, it stays closed when the page is opened again", () => {
    back();
    door.props!.onSigningUp!(false);
    expect(isSigningUp(tab)).toBe(false);
    expect(plain(back().markup)).not.toContain("2 of 2");
  });

  test("after Log in it doesn't open, nor back without signing in, nor on a later visit", () => {
    expect(plain(back(false).markup)).not.toContain("2 of 2");
    expect(plain(open(true).markup)).not.toContain("2 of 2");
    door.props!.onSigningUp!(false);
    expect(plain(back().markup)).not.toContain("2 of 2");
  });

  test("not until the account is known to have no team, and never for one that has", () => {
    server.hasTeam = undefined;
    expect(plain(back().markup)).not.toContain("2 of 2");
    server.hasTeam = true;
    expect(plain(back().markup)).not.toContain("2 of 2");
  });

  test("once the team is saved it is forgotten, and a refused save keeps it", async () => {
    const save = () => door.props!.onSave({ squad: FULL, answers: { teamName: "Baron Steal FC", favouriteTeam: "t1", country: "United Kingdom", ticked: true } });
    back();
    server.save.mockRejectedValueOnce(new ConvexError({ rule: "seasonOver" }));
    expect(await save()).toHaveProperty("refused");
    expect(isSigningUp(tab)).toBe(true);
    expect(await save()).toEqual({ saved: true });
    expect(isSigningUp(tab)).toBe(false);
  });

  test("a squad that no longer fits says why instead", () => {
    server.frontDoor = reads(PLAYERS.map((p) => ({ ...p, priceWon: p.priceWon * 2 })));
    const { markup } = back();
    expect(plain(markup)).not.toContain("2 of 2");
    expect(markup).toMatch(SAVE_OFF);
  });
});

// Spec/16, One account, two regions: a manager with a team in the other region starts this one on the short sheet.
describe("a manager with a team in the other region", () => {
  const team = { squad: FULL, teamName: "Baron Steal EU", favouriteTeam: "g2" };
  beforeEach(() => {
    server.hasTeam = false;
    server.plays = true;
  });

  test("Save team offers the short sheet for this region; a new sign-up, or a visitor, gets none", () => {
    open(true);
    expect(door.props!.secondTeam?.region).toBe(REGION.name);
    server.plays = false;
    open(true);
    expect(door.props!.secondTeam).toBeUndefined();
    open(false);
    expect(door.props!.secondTeam).toBeUndefined();
  });

  test("the page waits to know which sheet Save team opens", () => {
    server.plays = undefined;
    expect(open(true).markup).toContain(`aria-label="${WORDS.loading}"`);
  });

  test("its Save team sends this region's season, the squad and the two answers, then forgets the kept squad", async () => {
    open(true);
    expect(await door.props!.secondTeam!.onSave(team)).toEqual({ saved: true });
    expect(server.saveSecond).toHaveBeenCalledWith({ ...REGION_SEASON, ...team });
    expect(server.save).not.toHaveBeenCalled();
    expect(browser.getItem(GUEST_SQUAD_KEY)).toBeNull();
  });

  test("a refusal says why, and the squad stays kept", async () => {
    server.saveSecond.mockRejectedValueOnce(new ConvexError({ rule: "hasTeam" }));
    open(true);
    expect(await door.props!.secondTeam!.onSave(team)).toEqual({ refused: SAVE_REFUSED.hasTeam });
    expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: FULL });
  });
});

describe("a closed test's invite link (spec/10, The road to launch, step 2; #759)", () => {
  const CODE = "AAAA-4TQ1";
  const saveTeam = () => door.props!.onSave({ squad: FULL, answers: { teamName: "Baron Steal FC", favouriteTeam: "t1", country: "United Kingdom", ticked: true } });

  /** The page an invite's link opens. */
  const openLink = async () => {
    const router = routerAt(`/invite/${CODE}`);
    await router.load();
    return open(true, router);
  };

  test("it opens the front door, its code kept for a visitor who looks round or comes back another day", async () => {
    expect(await htmlAt(`/invite/${CODE}`)).toContain('data-screen="pick-team-signed-out"');
    effects.length = 0;
    await openLink();
    afterRender();
    expect(browser.getItem(INVITE_KEY)).toBe(CODE);
  });

  test("Save team on the link's own page sends its code, over an older link's and where the browser keeps nothing", async () => {
    browser.setItem(INVITE_KEY, "AAAA-OLD2");
    await openLink();
    await saveTeam();
    expect(server.save).toHaveBeenLastCalledWith(expect.objectContaining({ invite: CODE }));
    server.save.mockClear();
    denyStorage();
    vi.spyOn(console, "error").mockImplementation(noop);
    await openLink();
    await saveTeam();
    expect(server.save).toHaveBeenLastCalledWith(expect.objectContaining({ invite: CODE }));
  });

  test("Save team sends the code, then forgets it with the squad", async () => {
    browser.setItem(INVITE_KEY, CODE);
    open(true);
    expect(await saveTeam()).toEqual({ saved: true });
    expect(server.save).toHaveBeenCalledWith(expect.objectContaining({ invite: CODE, teamName: "Baron Steal FC" }));
    expect(browser.getItem(INVITE_KEY)).toBeNull();
  });

  test("a refused Save keeps the code for the next try", async () => {
    browser.setItem(INVITE_KEY, CODE);
    server.save.mockRejectedValue(new ConvexError({ rule: "seasonOver" }));
    open(true);
    expect(await saveTeam()).toHaveProperty("refused");
    expect(browser.getItem(INVITE_KEY)).toBe(CODE);
  });

  test("with no link opened, Save team sends no invite", async () => {
    open(true);
    await saveTeam();
    expect(server.save.mock.calls[0]![0]).not.toHaveProperty("invite");
  });

  test("an account that already has a team drops the code", () => {
    browser.setItem(INVITE_KEY, CODE);
    server.hasTeam = true;
    open(true);
    afterRender();
    expect(browser.getItem(INVITE_KEY)).toBeNull();
  });
});
