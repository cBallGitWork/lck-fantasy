// @vitest-environment node
// The Leagues page on a deployment: its list and tables read from the server (spec/08, The Leagues page).
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { getFunctionName, type FunctionReference } from "convex/server";
import type { EarlyMember, OffTable } from "../../../convex/leagues/page";
import type { Standings, StandingsRow } from "../../../convex/leagues/standings";
import { useState } from "react";
import { expectInOrder, html, htmlAt, noop, plain } from "../../testing/render";
import { keptStorage, stubStorage } from "../../testing/storage";
import { GUEST_LEAGUE_KEY, readLinkedLeague } from "../pick-team-signed-out/guestSquad";
import { LEAGUE_NAME_MAX, SCORING_WEEKS } from "./fixtures";
import { given, Stepped, type Step } from "../../testing/steps";
import { LeagueTable } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { ServerLeagues } from "./ServerLeagues";
import { PAGE_SIZE } from "./server";
import { CreateSheet } from "./Sheets";
import { chaseText, WORDS } from "./words";

// With `late`, your leagues are still loading on the page's first draw and arrive on its next, the page still mounted.
const server = vi.hoisted(() => ({
  mine: undefined as unknown,
  late: false,
  tables: {} as Record<string, unknown>,
  captains: undefined as unknown,
  offTable: [] as OffTable[],
  members: { results: [] as EarlyMember[], status: "Exhausted" },
  /** What each draw asked `membersOffTable` for: its args, or "skip". */
  offTableAsks: [] as unknown[],
  mutation: vi.fn(async (): Promise<unknown> => null),
}));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (_query: unknown, args: "skip" | { league?: string; gameweek?: number; entries?: string[]; page?: number }) => {
    const [arrived, arrive] = useState(false);
    // As convex 1.50 does: a table asked for anew, as when its page changes, reads as loading until the server answers (#1240).
    const [askedPage, askPage] = useState<number>();
    if (args === "skip") return undefined;
    if (args.entries !== undefined) return server.captains;
    if (args.league !== undefined) {
      if (args.page !== askedPage) {
        askPage(args.page);
        if (askedPage !== undefined) return undefined;
      }
      return paged(server.tables[args.league], args.page);
    }
    if (!server.late || arrived) return server.mine;
    arrive(true);
    return undefined;
  },
  useQueries: (requests: Record<string, { args: { league: string } }>) => Object.fromEntries(Object.entries(requests).map(([key, { args }]) => [key, paged(server.tables[args.league])])),
  usePaginatedQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (getFunctionName(query) === "leagues/page:leagueMembers") return args === "skip" ? { results: [], status: "LoadingFirstPage", loadMore: () => {} } : { ...server.members, loadMore: () => {} };
    expect(getFunctionName(query)).toBe("leagues/page:membersOffTable");
    server.offTableAsks.push(args);
    return { results: args === "skip" ? [] : server.offTable, status: "Exhausted", isLoading: false, loadMore: () => {} };
  },
  useMutation: () => server.mutation,
}));

/** A table as the server sends a page of it, or with no page asked the reader's own row alone. */
function paged(table: unknown, page?: number) {
  if (table === null || table === undefined) return table;
  const { rows } = table as Standings;
  const shown = page === undefined ? [] : rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return { ...(table as Standings), size: rows.length, runs: page === undefined ? [] : [shown], rows: [...shown, ...rows.filter((one) => one.mine && !shown.includes(one))] };
}

// The league in the address, for a page drawn outside the router's routes.
const address = vi.hoisted(() => ({ leagueId: undefined as string | undefined }));
vi.mock("@tanstack/react-router", async (actual) => {
  const router = await actual<typeof import("@tanstack/react-router")>();
  return { ...router, useParams: ((options) => (address.leagueId ? { leagueId: address.leagueId } : router.useParams(options))) as typeof router.useParams };
});

const signedIn = vi.hoisted(() => ({ value: true }));
/** What each main action the page drew does when pressed, by its label. */
const mainActions = vi.hoisted(() => new Map<unknown, () => void>());
vi.mock("../../parts", async (actual) => {
  const parts = await actual<typeof import("../../parts")>();
  return {
    ...parts,
    useSignIn: () => ({ open: [], signedIn: signedIn.value, signedOut: !signedIn.value, signIn: async () => {}, signOut: async () => {} }),
    MainAction: (props: Parameters<typeof parts.MainAction>[0]) => {
      mainActions.set(props.children, props.onClick ?? noop);
      return <parts.MainAction {...props} />;
    },
  };
});

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());

const row = (rank: number, teamName: string, mine = false, chase: StandingsRow["chase"] = null): StandingsRow => ({
  entry: `entry-${rank}` as StandingsRow["entry"],
  rank,
  move: rank === 1 ? 1 : null,
  teamName,
  manager: `Manager ${rank}`,
  country: "United Kingdom",
  week: 50 - rank,
  total: 200 - rank,
  mine,
  hasTier: true,
  chase,
});

const PUB: Standings = {
  league: { kind: "private", name: "Pub League", startGameweek: 1, role: "maker", code: "PUB-7K2Q" },
  week: 3,
  rows: [row(1, "Minji's Mains"), row(2, "Baron Steal FC", true, { kind: "chasing", points: 1, rank: 1 })],
};

beforeEach(() => {
  signedIn.value = true;
  server.late = false;
  server.captains = undefined;
  server.offTable = [];
  server.members = { results: [], status: "Exhausted" };
  server.offTableAsks = [];
  server.mine = {
    leagues: [
      { id: "overall", kind: "overall", size: 3 },
      { id: "uk", kind: "country", country: "United Kingdom", size: 2 },
      { id: "t1", kind: "team", team: "T1", size: 2 },
      { id: "pub", kind: "private", name: "Pub League", code: "PUB-7K2Q", startGameweek: 1, maker: true, size: 2 },
    ],
    privates: { count: 1, cap: 25 },
    gameweek: { number: 4, deadlinePassed: false },
    startChoices: [{ gameweek: 4, deadline: Date.UTC(2027, 0, 20, 7, 45) }],
  };
  server.tables = {
    overall: { league: { kind: "overall" }, week: 3, rows: [row(1, "Unkillable FC"), row(2, "Baron Steal FC", true), row(3, "Moss Rock")] },
    uk: { league: { kind: "country", country: "United Kingdom" }, week: 3, rows: [row(1, "Baron Steal FC", true)] },
    t1: { league: { kind: "team", team: "T1" }, week: 3, rows: [row(1, "Unkillable FC"), row(2, "Baron Steal FC", true)] },
    pub: PUB,
    nobody: null,
  };
});

describe("the Leagues page on the server", () => {
  test("spec/08: /leagues opens Overall's table, your leagues beside it with your rank in each", async () => {
    const out = plain(await htmlAt("/leagues"));
    expectInOrder(out, ["Leagues", "Overall", "Season", "Unkillable FC", "Baron Steal FC", "Moss Rock", "Your leagues", "Overall · ", "2", "of 3", "United Kingdom", "1", "T1 supporters", "2", "Pub League", "2", "2 managers"]);
  });

  test("LG-1316: ranked past 50, your rank shows in your list and the head, and Find me turns to your page", async () => {
    const mine = 61;
    server.tables.overall = { league: { kind: "overall" }, week: 3, rows: Array.from({ length: 120 }, (_, i) => row(i + 1, `Team ${i + 1}`, i + 1 === mine)) };
    const out = await htmlAt("/leagues");
    expectInOrder(plain(out), ["Leagues", "Overall", "Rank 61", "Team 1", "Team 50", "123Find me", "Your leagues", "61"]);
    expect(plain(out)).not.toMatch(/Team (51|61)(?!\d)/);
    address.leagueId = "overall";
    try {
      const found = html(<Stepped draw={ServerLeagues} steps={[(page) => given(page, OverallTable).onFindMe(), noop]} />);
      expect(found).toMatch(/<tr class="table__row--opens leagues__mine">(?:(?!<\/tr>)[^])*Team 61/);
      expect(plain(found)).not.toMatch(/Team 50(?!\d)/);
    } finally {
      address.leagueId = undefined;
    }
  });

  test("spec/08: no Captain column until the Captains are read, but the Week column shows", async () => {
    const out = plain(await htmlAt("/leagues"));
    expect(out).toContain("Week 3");
    expect(out).not.toContain(WORDS.captain);
  });

  test("spec/08: after the deadline each row has its Captain, both under Double Captain", async () => {
    const [faker, chovy] = [{ team: "T1", name: "Faker" }, { team: "GEN", name: "Chovy" }];
    server.captains = [{ entry: "entry-1", captains: [chovy, faker] }, { entry: "entry-2", captains: [faker] }];
    const out = plain(await htmlAt("/leagues"));
    expectInOrder(out, [WORDS.captain, "Week 3", "Unkillable FC", "GEN", "Chovy", "T1", "Faker", "Baron Steal FC", "T1", "Faker"]);
  });

  test("spec/08: a private league's table, with its code and your chase tag", async () => {
    const out = plain(await htmlAt("/leagues/pub"));
    expectInOrder(out, ["Pub League", "LCK 2027 · from Week 1", "PUB-7K2Q", "Minji's Mains", "Baron Steal FC", chaseText({ kind: "chasing", points: 1, rank: 1 })]);
  });

  test("#1169: the maker's own league opens without asking for its members off the table, read only while Remove a manager is open", async () => {
    expect(plain(await htmlAt("/leagues/pub"))).toContain("Minji's Mains");
    expect(server.offTableAsks.length).toBeGreaterThan(0);
    expect(server.offTableAsks.every((asked) => asked === "skip")).toBe(true);
  });

  test("spec/08: once the season's last deadline has passed no week is left to count from, so Create is off and says why", async () => {
    expect(plain(await htmlAt("/leagues"))).not.toContain(WORDS.noWeeksLeft);
    server.mine = { ...(server.mine as object), startChoices: [] };
    const out = await htmlAt("/leagues");
    expectInOrder(plain(out), [WORDS.create, WORDS.join, WORDS.noWeeksLeft]);
    expect(out.match(/<button[^>]*disabled=""[^>]*>(Create a league|Join a league)<\/button>/g)).toHaveLength(1);
  });

  const early = (n: number, mine = false): EarlyMember => ({ entry: `entry-${n}` as EarlyMember["entry"], teamName: `Team ${n}`, country: "Japan", supports: "DK", mine });
  const notStarted = { league: { kind: "private", name: "Pub League", startGameweek: 4, role: "visitor" }, week: null, rows: [], startsAt: Date.UTC(2027, 0, 20, 7, 45) };

  test("a private league with no table yet shows who is in it, yours first, and when it starts, to a visitor too (Craig, 1 Jan 2027)", async () => {
    server.tables.pub = notStarted;
    server.members.results = [early(1), early(2, true)];
    expectInOrder(plain(await htmlAt("/leagues/pub")), ["Pub League", "2 managers", "Week 4 starts Wed 20 Jan", "Supports", "Team 2", "DK", "Team 1", "DK"]);
    signedIn.value = false;
    expect(plain(await htmlAt("/leagues/pub"))).toContain("Team 1");
  });

  test("a league past one page of managers shows a page of them at a time; until every one is read it loads", async () => {
    server.tables.pub = notStarted;
    server.members.results = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => early(100 + i));
    const out = plain(await htmlAt("/leagues/pub"));
    expectInOrder(out, [`${PAGE_SIZE + 1} managers`, "Team 100", "12Find me"]);
    expect(out).not.toContain(`Team ${100 + PAGE_SIZE}`);
    server.members.status = "CanLoadMore";
    expect(plain(await htmlAt("/leagues/pub"))).not.toContain("Team 100");
  });

  test("LG-813: an address naming no league says so (plate.md, States: Empty)", async () => {
    const out = plain(await htmlAt("/leagues/nobody"));
    expect(out).toContain(WORDS.noSuchLeague);
    expect(out).not.toContain("Unkillable FC");
  });

  test("spec/08: anyone signed out reads a league's table by its address, with no list and no code", async () => {
    signedIn.value = false;
    server.tables.pub = { ...PUB, league: { kind: "private", name: "Pub League", startGameweek: 1, role: "visitor" }, rows: PUB.rows.map((r) => ({ ...r, mine: false, chase: null })) };
    const out = plain(await htmlAt("/leagues/pub"));
    expect(out).toContain("Minji's Mains");
    expect(out).not.toMatch(/Your leagues|PUB-7K2Q/);
  });

  test("spec/09: signed in with no team, /leagues starts at the front door, as Home does", async () => {
    server.mine = null;
    expect(plain(await htmlAt("/leagues"))).not.toContain("Your leagues");
  });

  test("spec/08: a league's link opens Join a league over your leagues, the code in", async () => {
    const out = await htmlAt("/leagues/join/gank-4tq1");
    expectInOrder(plain(out), ["Join a league", "Code or link"]);
    expect(out).toContain('value="GANK-4TQ1"');
  });

  test("#1054: a league's link drawn while your leagues load keeps Join a league open, the code in, once they arrive", async () => {
    server.late = true;
    const out = await htmlAt("/leagues/join/GANK-4TQ1");
    expect(plain(out)).toContain("Your leagues");
    expect(out).toContain('value="GANK-4TQ1"');
  });

  test("LG-080: a league's link with no team keeps its code for after sign-up; opened with a team, it is forgotten", async () => {
    const storage = keptStorage();
    stubStorage(storage);
    signedIn.value = false;
    expect(plain(await htmlAt("/leagues/join/GANK-4TQ1"))).not.toContain("Join a league");
    expect(storage.getItem(GUEST_LEAGUE_KEY)).toBe("GANK-4TQ1");
    expect(readLinkedLeague(storage)).toBeUndefined();
    await htmlAt("/leagues/join/GANK-4TQ1?league=k57abc");
    expect(readLinkedLeague(storage)).toBe("k57abc");

    signedIn.value = true;
    expect(await htmlAt("/leagues/join/GANK-4TQ1")).toContain('value="GANK-4TQ1"');
    expect(storage.getItem(GUEST_LEAGUE_KEY)).toBeNull();
    expect(readLinkedLeague(storage)).toBeUndefined();
  });
});

describe("#1240: Remove a manager in a league read from the server", () => {
  /** Pub League's page after `steps`, each taken on what it last drew; a press while the table loads finds nothing to press. */
  const drawn = (...steps: Step[]) => {
    address.leagueId = "pub";
    try {
      return html(<Stepped draw={ServerLeagues} steps={steps} />);
    } finally {
      address.leagueId = undefined;
    }
  };
  // What Remove a manager and Done each tell the page as they are pressed.
  const removing = (on: boolean): Step => (page) => given(page, LeagueTable).onRemoving!(on);
  /** The table goes to Loading and back as another page of it is asked for. */
  const turning = (to: number): Step => (page) => given(page, LeagueTable).onPage(to);
  const loads = noop;
  /** Whom the Remove keys drawn are for: every row but the maker's own. */
  const removeKeys = (out: string) => [...out.matchAll(/aria-label="Remove ([^"]+)"/g)].map(([, team]) => plain(team!));
  const OTHERS = ["Minji's Mains"];

  test("one press shows Done and the Remove keys", () => {
    const out = drawn(removing(true));
    expect(plain(out)).toContain(WORDS.done);
    expect(plain(out)).not.toContain(WORDS.admin);
    expect(removeKeys(out)).toEqual(OTHERS);
  });

  test("still removing once another page has loaded, its managers with their Remove keys", () => {
    server.tables.pub = { ...PUB, rows: [...PUB.rows, ...Array.from({ length: PAGE_SIZE }, (_, i) => row(i + 3, `Team ${i + 3}`))] };
    const out = drawn(removing(true), turning(2), loads);
    expect(plain(out)).toContain(WORDS.done);
    expect(removeKeys(out)).toEqual(["Team 51", "Team 52"]);
  });

  test("Done puts Admin back, and the next press works first time too", () => {
    const done = drawn(removing(true), removing(false));
    expect(plain(done)).toContain(WORDS.admin);
    expect(removeKeys(done)).toEqual([]);
    expect(plain(done)).toContain("Minji's Mains");
    const again = drawn(removing(true), removing(false), removing(true));
    expect(plain(again)).toContain(WORDS.done);
    expect(removeKeys(again)).toEqual(OTHERS);
  });
});

describe("a sheet's key while its call runs", () => {
  const press = (label: string) => mainActions.get(label)?.();
  /** Lets a call's answer land. */
  const answered = () => new Promise((resolve) => setTimeout(resolve));

  const createSheet = (onCreate: () => Promise<boolean>) =>
    html(<CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={{ count: 1, cap: 25 }} initialName="Office Rift" onCreate={onCreate} onClose={noop} />);

  test("a refused Create can be pressed again; a league made can't be made twice", async () => {
    const onCreate = vi.fn(async () => true).mockResolvedValueOnce(false);
    createSheet(onCreate);
    press(WORDS.createKey);
    press(WORDS.createKey);
    expect(onCreate).toHaveBeenCalledTimes(1);
    await answered();
    press(WORDS.createKey);
    expect(onCreate).toHaveBeenCalledTimes(2);
    await answered();
    press(WORDS.createKey);
    expect(onCreate).toHaveBeenCalledTimes(2);
  });

  test.each([
    ["a wrong code", async () => ({ wrong: { rule: "noCode", code: "NOPE-0000" } })],
    ["a call that fails", () => Promise.reject(new Error("offline"))],
  ])("spec/08: a double click on Join sends the code once, and %s can be tried again", async (_outcome, answer) => {
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    server.mutation.mockReset().mockImplementation(answer);
    await htmlAt("/leagues/join/NOPE-0000");
    press(WORDS.joinKey);
    press(WORDS.joinKey);
    expect(server.mutation).toHaveBeenCalledTimes(1);
    await answered();
    press(WORDS.joinKey);
    expect(server.mutation).toHaveBeenCalledTimes(2);
    await answered();
    logged.mockRestore();
  });
});

test.each(["nobody", "constructor", "toString", "__proto__"])("an address that names no league says so: %s", async (id) => {
  server.tables = Object.assign(Object.create(null), { [id]: null });
  expect(plain(await htmlAt(`/leagues/${id}`))).toContain(WORDS.noSuchLeague);
});
