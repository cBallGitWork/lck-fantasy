// @vitest-environment node
// A manager's page on a deployment (spec/12, Manager profile; #847): anyone's, by the entry a league's row names.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { StandingsRow } from "../../../convex/leagues/standings";
import type { TablePage } from "../../../convex/leagues/tablePage";
import type { ManagerProfile, ProfileWeek } from "../../../convex/profile/page";
import { WON_PER_M } from "../../../shared/money";
import { NO_SIGN_IN, type SignIn } from "../../parts";
import { PATHS } from "../../paths";
import { shownWeek } from "../../server/liveWeek";
import { FIGURES, GAMES, MY_WEEK, WEDNESDAY } from "../../testing/playedWeek";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { dataOf, refusedLine, type ProfileReads } from "./server";
import { followCapped, transfersCost, WORDS } from "./words";

const NO_CHEERS = { list: [], more: false };
const server = vi.hoisted(() => ({ profile: undefined as unknown, week: undefined as unknown, cheers: undefined as unknown, games: undefined as unknown, follow: undefined as unknown, asked: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: "skip" | Record<string, unknown>) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":managerProfile")) return args.manager === "e1" ? server.profile : null;
    if (name.endsWith(":managerWeek")) return (server.asked.push(args.gameweek), server.week);
    if (name.endsWith(":weekCheers")) return server.cheers;
    if (name.endsWith(":followState")) return server.follow;
    if (name.endsWith(":playedGames")) return server.games;
    if (name.endsWith(":weekFigures")) return FIGURES;
    return [];
  },
  useQueries: (queries: object) => Object.fromEntries(Object.keys(queries).map((id) => [id, TABLES[id]])),
  useMutation: () => async () => null,
}));
vi.mock("../../parts", async (actual) => ({ ...(await actual<typeof import("../../parts")>()), useZone: () => "Europe/London" }));

const row = (entry: string, rank: number): StandingsRow => ({ entry: entry as Id<"entries">, rank, total: 100, mine: false, move: 2, teamName: entry, manager: null, country: "KR", week: 0, hasTier: true, chase: null });
/** A season table as a rank reads it: the manager's row alone, out of `size`. */
const table = (size: number, mine: StandingsRow): TablePage => ({ league: { kind: "overall" }, week: 3, rows: [mine], size, runs: [] });
const TABLES: Record<string, TablePage> = { overall: table(3, row("e1", 2)), office: table(1, row("e1", 1)) };

const week = (gameweek: number, more: Partial<ProfileWeek> = {}): ProfileWeek => ({
  gameweek, final: true, points: 50, rank: 9, weekRank: 4, move: 1, transfers: 0, hit: 0, bank: 1 * WON_PER_M, value: 99 * WON_PER_M, buff: null, ...more,
});
const FAKER = { pick: { role: "mid" as const, id: "Faker", teamId: "T1" }, name: "Faker", won: 12 * WON_PER_M };
const CHOVY = { pick: { role: "mid" as const, id: "Chovy", teamId: "GEN" }, name: "Chovy", won: 13 * WON_PER_M };
const PROFILE: ManagerProfile = {
  entry: "e1" as Id<"entries">, team: "Baron Nashers", country: "KR",
  leagues: [{ id: "overall" as Id<"leagues">, kind: "overall" }, { id: "office" as Id<"leagues">, kind: "private", name: "Office" }, { id: "new" as Id<"leagues">, kind: "private", name: "Not started" }],
  weeks: [week(3, { final: false, points: 20, rank: null, weekRank: null, move: null, transfers: 2, hit: 6 }), week(2), week(1, { points: 30, bank: null, value: null })],
  transfers: [{ gameweek: 3, at: WEDNESDAY, buff: null, hits: 1, unlimited: false, swaps: [{ slot: "mid", out: CHOVY, in: FAKER, gained: 5 }, { slot: "mid", out: FAKER, in: CHOVY, gained: null }] }],
  buffsLeft: ["Remake"], pastSeasons: [],
};
const games = shownWeek(GAMES, [], [], MY_WEEK.rules.bestGames);
const read = (more: Partial<ProfileReads> = {}) =>
  dataOf({ profile: PROFILE, follow: "follow", shown: 3, week: MY_WEEK, games, figures: FIGURES, cheers: { list: [{ kind: "jeer", text: "SELL HIM", from: "Bo's Boys" }], more: false }, tableOf: (id) => TABLES[id], zone: "Europe/London", ...more });

describe("the reads as the page's data", () => {
  test("the week on show is scored on its games, the hit off, with its Average, and the Highest by whose team it is", () => {
    const shown = read().weeks[0]!;
    // As Points scores the same team: 18 (serverPoints.test.tsx).
    expect(shown).toMatchObject({ week: 3, points: 18, final: false, average: 21, highest: 44, highestBy: "e1", cheers: [{ kind: "jeer", line: "SELL HIM", fromTeam: "Bo's Boys" }] });
    expect(shown.team).toHaveLength(MY_WEEK.squad.starters.length + MY_WEEK.squad.bench.length);
    expect(shown.team!.find((one) => one.slot === "mid")).toMatchObject({ id: "faker", mark: "C", points: 13, own: 9, by: 1.5, series: [{ day: "Wed 13 Jan", opponent: "HLE", result: "W 2–1" }] });
    expect(shown.team!.find((one) => one.slot === "bench1")).toMatchObject({ name: "Bidi", plays: "mid", points: 6 });
  });

  test("a final week's auto-sub stands in the slot he fills, the starter he replaced on the bench, both marked, and the seven add up to the total before the hit (#1075)", () => {
    const final = shownWeek({ ...GAMES, final: true }, [], [], MY_WEEK.rules.bestGames);
    const { points, team } = read({ games: final }).weeks[0]!;
    const inSlot = (slot: string) => team!.find((one) => one.slot === slot);
    // Siwoo had no game: Bidi, first on the bench, came on at Flex, as on Points.
    expect(inSlot("flex")).toMatchObject({ name: "Bidi", plays: "mid", points: 6, autoSub: true });
    expect(inSlot("bench1")).toMatchObject({ name: "Siwoo", points: undefined, autoSub: true, series: [] });
    expect(team!.filter((one) => one.autoSub)).toHaveLength(2);
    const seven = team!.filter((one) => !one.slot.startsWith("bench")).reduce((all, one) => all + (one.points ?? 0), 0);
    expect(seven - MY_WEEK.hits * MY_WEEK.rules.hitPoints).toBe(points);
    // Until the week is final each starter stands.
    expect(read().weeks[0]!.team!.filter((one) => one.autoSub)).toEqual([]);
  });

  test("a week not on show, or still loading, has its stored points and no team yet", () => {
    expect(read().weeks[1]).toEqual({ week: 2, points: 50, final: true });
    const loading = read({ week: undefined, games: undefined, figures: undefined, cheers: undefined }).weeks[0]!;
    expect(loading.points).toBe(20);
    expect(loading.team).toBeUndefined();
    expect(loading.cheers).toBeUndefined();
  });

  test("a series he played for a team other than his pick's, as after a late move, has its opponent and score from the team he played for (#1076)", () => {
    // Saved as HLE, he played T1's 2–1 win over HLE: the opponent is HLE and the result a win, not T1 and a loss.
    const starters = MY_WEEK.squad.starters.map((one) => (one.slot === "mid" ? { ...one, pick: { ...one.pick, teamId: "HLE" } } : one));
    const shown = read({ week: { ...MY_WEEK, squad: { ...MY_WEEK.squad, starters } } }).weeks[0]!;
    expect(shown.team!.find((one) => one.slot === "mid")!.series).toEqual([{ day: "Wed 13 Jan", opponent: "HLE", result: "W 2–1" }]);
  });

  test("a series still to come is his fixture with no result, not Didn't play", () => {
    const coming = shownWeek({ final: false, series: [] }, [], [{ id: "s9", startsAt: WEDNESDAY, teams: ["T1", "GEN"], over: false } as never], 2);
    expect(read({ games: coming }).weeks[0]!.team!.find((one) => one.slot === "mid")!.series).toEqual([{ day: "Wed 13 Jan", opponent: "GEN" }]);
  });

  test("a series being played has its score so far and is marked live; a finished one isn't", () => {
    const playing = { ...games, series: games.series.map((one) => ({ ...one, state: "live" as const })) };
    const of = (read: ProfileReads["games"]) => dataOf({ profile: PROFILE, follow: "follow", shown: 3, week: MY_WEEK, games: read, figures: FIGURES, cheers: undefined, tableOf: (id) => TABLES[id], zone: "Europe/London" }).weeks[0]!.team!.find((one) => one.slot === "mid")!.series[0]!;
    expect(of(playing)).toMatchObject({ opponent: "HLE", live: true });
    expect(of(playing).result).toMatch(/^\d–\d$/);
    expect(of(games)).not.toHaveProperty("live");
  });

  test("a week with no points stored yet has none, nor a total: a dash, never 0", () => {
    const unscored = read({ profile: { ...PROFILE, weeks: [week(3, { final: false, points: null }), week(2)] }, week: undefined });
    expect(unscored.weeks[0]).not.toHaveProperty("points");
    expect(unscored.history[0]).not.toHaveProperty("points");
    expect(unscored.history[0]).not.toHaveProperty("total");
    expect(unscored.history[1]).toMatchObject({ points: 50, total: 50 });
  });

  test("History totals up to each week; a week being played takes Overall's rank as it stands, and one with no team no money", () => {
    const { history } = read();
    expect(history.map(({ week: number, total, overall }) => [number, total, overall])).toEqual([[3, 100, 2], [2, 80, 9], [1, 30, 9]]);
    expect(history[0]).toMatchObject({ transfers: 2, cost: 6, weekRank: undefined, bankM: 1, valueM: 99 });
    expect(history[2]).toMatchObject({ bankM: undefined, valueM: undefined });
  });

  test("the head has their own tier and rank, and Leagues the rest; one with no table yet has no rank", () => {
    const { manager, leagues } = read();
    expect(manager.overall).toMatchObject({ rank: 2, move: 2 });
    expect(leagues).toEqual([{ id: "office", name: "Office", rank: 1, move: 2 }, { id: "new", name: "Not started", rank: null, move: null }]);
  });

  test("what a week's transfers cost: its hits, else the free ones used, or Unlimited, after the buff", () => {
    expect(transfersCost({ buff: "Double Captain", hits: 3, unlimited: false, made: 5 })).toBe("Double Captain · 3 hits");
    expect(transfersCost({ buff: null, hits: 0, unlimited: false, made: 1 })).toBe("1 free");
    expect(transfersCost({ buff: "Remake", hits: 0, unlimited: true, made: 6 })).toBe(`Remake · ${WORDS.unlimited}`);
  });
});

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => Object.assign(server, { profile: PROFILE, week: MY_WEEK, games: GAMES, cheers: NO_CHEERS, follow: "follow", asked: [] }));
  const ME: SignIn = { ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" };
  const page = async (query = "", signIn: SignIn = ME, id = "e1") => plain(await htmlAt(`${PATHS.profile.replace("$managerId", id)}${query}`, signIn));

  test("a real manager's page: their team, the latest week and Follow", async () => {
    expectInOrder(await page(), ["Baron Nashers", "Week 3", "18", "Not final", "Follow", "Points", "Faker", "Cheers and jeers", WORDS.noCheers, "Leagues", "Office"]);
    expect(server.asked).toContain(3);
  });

  test("a final week's auto-sub and the starter he replaced each carry the swap mark after the role's name (#1075)", async () => {
    server.games = { ...GAMES, final: true };
    const out = await htmlAt(PATHS.profile.replace("$managerId", "e1"), ME);
    expect(out.match(/swap-mark--sub/g)).toHaveLength(2);
    expectInOrder(plain(out), ["Flex", "Bidi", "Bench", "Siwoo", WORDS.didntPlay]);
  });

  test("#1175: with more sent than the list holds, the count reads 100+; with 100 sent, a plain 100", async () => {
    const list = Array.from({ length: 100 }, (_, i) => ({ kind: "jeer", text: `JEER ${i}`, from: "Bo's Boys" }));
    server.cheers = { list, more: true };
    expectInOrder(await page(), ["Cheers and jeers", "100+", "JEER 0"]);
    server.cheers = { list, more: false };
    const out = await page();
    expectInOrder(out, ["Cheers and jeers", "100", "JEER 0"]);
    expect(out).not.toContain("100+");
  });

  test("Highest's link opens the week it names; a week they haven't, the latest", async () => {
    await page("?week=2");
    expect(new Set(server.asked)).toEqual(new Set([2]));
    server.asked = [];
    await page("?week=99");
    expect(new Set(server.asked)).toEqual(new Set([3]));
  });

  test("the key reads as the server says; your own page has none; a visitor sees Follow", async () => {
    for (const [follow, key] of [["requested", "Requested"], ["following", "✓ Following"]] as const) {
      server.follow = follow;
      expect(await page()).toContain(key);
    }
    server.follow = "self";
    expect(await page()).not.toMatch(/Follow|Requested/);
    expect(await page("", { ...NO_SIGN_IN, signedOut: true })).toContain("Follow");
  });

  test("before their first deadline: the head and the leagues, and No points yet", async () => {
    server.profile = { ...PROFILE, weeks: [], transfers: [] };
    const out = await page();
    expectInOrder(out, ["Baron Nashers", "Follow", "No points yet", "Leagues"]);
    expect(out).not.toContain("Week ");
  });

  test("spec/03: a week with no team saved for its split has empty slots", async () => {
    server.week = { ...MY_WEEK, squad: { starters: [], bench: [] }, armband: { captain: "" }, hits: 0 };
    const out = await page();
    expect(out).toContain("Baron Nashers");
    expect(out).not.toContain("Faker");
  });

  test("an address naming nobody says so", async () => {
    expectInOrder(await page("", ME, "nobody"), [WORDS.noSuchManager, `${WORDS.leagues} ›`]);
  });
});

test("a follow refused at the cap says the cap; one by a manager who blocked you reads as any failure", () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(refusedLine({ rule: "followCap", cap: 50 })).toBe(followCapped(50));
  expect(refusedLine({ rule: "blocked" })).toBe(WORDS.followFailed);
  logged.mockRestore();
});
