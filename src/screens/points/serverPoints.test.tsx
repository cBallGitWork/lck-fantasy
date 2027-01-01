// @vitest-environment node
// Points on a deployment (spec/12, Points; #515): the manager's own squad scored on the week's stored games.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { LiveGame, WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { MyLeague } from "../../../convex/leagues/page";
import type { StandingsRow } from "../../../convex/leagues/standings";
import type { TablePage } from "../../../convex/leagues/tablePage";
import { LINE } from "../../fixtures/games";
import { NO_SIGN_IN } from "../../parts";
import { PATHS } from "../../paths";
import { expectInOrder, htmlAt, plain, text } from "../../testing/render";
import { FIGURES, GAMES, MINE, MY_WEEK, WEDNESDAY, WEEKS } from "../../testing/playedWeek";
import { bdd, canyon, coach, cuzz, delight, faker, ruler, siwoo, zeus } from "../../testing/serverWeek";
import { keptStorage, stubStorage } from "../../testing/storage";
import { SEASON_DATA } from "../../../shared/region";
import { PointsPage } from "./PointsPage";
import { shownWeek, type PlayedGames } from "../../server/liveWeek";
import type { OnSale } from "../../server/week";
import { dataOf, leaguesOf, namesFrom, type PointsReads } from "./server";
import { WORDS } from "./words";

const LEAGUE: MyLeague = { id: "overall" as Id<"leagues">, kind: "overall", size: 4 };
const row = (rank: number, total: number, mine = false): StandingsRow => ({
  entry: `e${rank}` as Id<"entries">, rank, total, mine, move: mine ? 1 : null, teamName: `Team ${rank}`, manager: null, country: "GB", week: 40, hasTier: true, chase: null,
});
// Your row alone, with the table's size and your gaps as the server reads them: 2nd of 4 is Grandmaster, 10 behind 1st
// in Challenger and 10 over 4th, where Master starts.
const TABLE: TablePage = {
  league: { kind: "overall" },
  week: 3,
  rows: [row(2, 100, true)],
  size: 4,
  runs: [],
  tierGaps: { promote: { points: 10, tier: { tier: "challenger", division: null } }, demote: { points: 10, tier: { tier: "master", division: null } } },
};

const ON_SALE: OnSale = [{ id: "Zeka", teamId: "HLE", role: "mid", won: 1, name: "Zekka" }];
const data = (week: Partial<typeof MY_WEEK> = {}, games: Partial<PlayedGames> = {}, live: LiveGame[] = [], schedule: WeekSeries[] = [], figures: PointsReads["figures"] = null, perfectRules: PointsReads["perfectRules"] = null) => {
  const own = { ...MY_WEEK, ...week };
  return dataOf({ mine: MINE, week: own, weeks: WEEKS, games: shownWeek({ ...GAMES, ...games }, live, schedule, MY_WEEK.rules.bestGames), figures, perfectRules, nameOf: namesFrom(own, ON_SALE), zone: "Europe/London" });
};
/** The week's Perfect score rules: the nine your squad is drawn from, no team cap, the Captain's ×1.5. */
const PERFECT_RULES: NonNullable<PointsReads["perfectRules"]> = {
  roster: [zeus, canyon, faker, ruler, delight, siwoo, coach, bdd, cuzz],
  squad: { starterSlots: SEASON_DATA.settings.squad.starterSlots, teamCap: null },
  captainMultiplier: 1.5,
};
const starter = (read: ReturnType<typeof data>, slot: string) => read.starters.find((one) => one.slot === slot)!;

describe("the week, scored", () => {
  test("the starters' points, the Captain's ×1.5 rounded down, less what the paid transfers cost", () => {
    const read = data();
    expect(starter(read, "mid")).toMatchObject({ mark: "C", points: 13, counts: true, captain: { before: 9, by: 1.5 } });
    // Zeus 7, Faker 13 and the coach's 4, less 6 for the hit; Bdd's 6 is on the bench.
    expect(read.total).toBe(18);
    // The week's hit, and the extra transfers it was for: the hit over the season's points a transfer.
    expect(read.hit).toEqual({ points: 6, transfers: 1 });
    expect(data({ hits: 2 }).hit).toEqual({ points: 12, transfers: 2 });
    expect(data({ hits: 0 }).hit).toBeUndefined();
    expect(read.bench[0]).toMatchObject({ name: "Bidi", points: 6, counts: false });
  });

  test("a series from his side, with its games, the lines as words and what counts", () => {
    expect(starter(data(), "mid").series).toEqual([
      expect.objectContaining({ id: "s1", day: "Wed 13 Jan", opponent: "HLE", score: [2, 1], state: "final", points: 9 }),
    ]);
    const [one] = starter(data(), "mid").series;
    expect(one).toMatchObject({ games: [{ game: 1, champion: "Azir", kda: [6, 1, 9], lines: [{ word: "Kills", points: 2 }, { word: LINE.gold, points: 1 }, { word: LINE.penta, points: 2 }], counted: true }, { won: false, counted: false }, { game: 3 }] });
    expect(starter(data(), "top").series).toMatchObject([{ opponent: "T1", score: [1, 2] }]);
    expect(starter(data(), "coach").series).toMatchObject([{ coachResult: 3, games: [{ champion: undefined, lines: [{ word: LINE.firstTower, points: 1 }, { word: LINE.baron, points: 1 }] }] }]);
  });

  test("spec/01: a bench player comes on for a starter with no game only once the week is final", () => {
    // Canyon and Siwoo have none: Bdd, a mid, can only take the flex.
    expect(data()).toMatchObject({ total: 18, final: false });
    const final = data({}, { final: true });
    expect(final).toMatchObject({ total: 24, final: true });
    // He stands in the slot he fills, and the starter he replaced takes his place on the bench (spec/12, Points).
    expect(starter(final, "flex")).toMatchObject({ name: "Bidi", plays: "mid", counts: true, points: 6, autoSub: true });
    expect(final.bench[0]).toMatchObject({ name: "Siwoo", points: undefined, counts: false, satOut: true, autoSub: true });
    expect([...final.starters, ...final.bench].filter((one) => one.autoSub)).toHaveLength(2);
    // Swapping their places changes no points: the total is the starters' as shown, less the hit.
    expect(final.starters.reduce((all, one) => all + (one.points ?? 0), 0) - (final.hit?.points ?? 0)).toBe(final.total);
  });

  test("spec/06: the bench counts under Bench Boost, and both Captains take Double Captain's multiplier", () => {
    const boosted = data({ buff: { effect: "benchBoost" } });
    expect(boosted.total).toBe(24);
    expect(boosted.bench[0]!.counts).toBe(true);
    const double = data({ buff: { effect: "doubleCaptain", multiplier: 2 }, armband: { captain: "Faker", secondCaptain: "Zeus" } });
    expect(double.starters.filter((one) => one.mark === "C").map((one) => one.points)).toEqual([14, 18]);
  });

  test("a Captain with no game yet has no working, and nobody is said to have sat out before the week is over", () => {
    const read = data({ armband: { captain: "Ruler" } });
    expect(starter(read, "bot")).toMatchObject({ mark: "C", points: undefined, satOut: false });
    expect(starter(read, "bot").captain).toBeUndefined();
  });
});

describe("live (spec/11, Live)", () => {
  const LISTED: WeekSeries = { id: "m1", teams: ["GEN", "DK"], startsAt: WEDNESDAY + 2 * 86_400_000, wins: [1, 0], bestOf: 3, over: false, games: [{ id: "x1", number: 1 }, { id: "x2", number: 2 }] };
  const canyon = (points: number) => ({ key: "player:Canyon", team: "GEN", points, lines: ["goldLeadAt" as const], linePoints: { goldLeadAt: 1 }, player: { role: "jungle" as const, champion: "Vi", kda: [1, 0, 2] as [number, number, number], multikill: 0 } });
  const read = (id: string, points: number, lengthSeconds: number, finished: boolean): LiveGame => ({
    id, state: finished ? "finished" : "polling", reading: { startedAt: LISTED.startsAt, lengthSeconds, finished, teams: ["DK", "GEN"], picks: [canyon(points)] },
  });

  test("a live game's points count at once, with its clock, and the series is live in every place", () => {
    const now = data({}, {}, [read("x1", 5, 1800, true), read("x2", 3, 860, false)], [LISTED]);
    expect(now.total).toBe(18 + 8);
    expect(starter(now, "jng")).toMatchObject({ points: 8, series: [{ id: "m1", opponent: "DK", state: "live", score: [1, 0], games: [{ game: 1, won: true, clock: undefined }, { game: 2, won: undefined, clock: "14:20" }] }] });
    expect(now.live).toEqual({ home: "GEN", away: "DK", game: 2 });
    expect(now.series.at(-1)).toMatchObject({ home: "GEN", away: "DK", score: [1, 0], state: "live" });
  });

  test("the Perfect score is worked out on the live points too, so it is never below the total (#1066)", () => {
    // Stored when T1 v HLE turned final: Canyon's live 8 isn't in it.
    const now = data({}, {}, [read("x1", 5, 1800, true), read("x2", 3, 860, false)], [LISTED], { ...FIGURES, perfect: 20 }, PERFECT_RULES);
    // Zeus 7, Canyon 8, Faker 9 as Captain 13, Bdd 6 at flex and T1's coach 4.
    expect(now.perfect).toBe(38);
    expect(now.perfect).toBeGreaterThanOrEqual(now.total);
    // Before anyone has played, or with no rules to work it out on, the stored one stands.
    expect(data({}, { series: [] }, [], [], FIGURES, PERFECT_RULES).perfect).toBe(61);
    expect(data({}, {}, [], [], FIGURES).perfect).toBe(61);
  });

  test("a series still to come is on his card and in the week's list, with its time", () => {
    const next = data({}, {}, [], [{ ...LISTED, startsAt: Date.UTC(2027, 0, 15, 8), wins: [0, 0] }]);
    const coming = { id: "m1", day: "Fri 15 Jan", local: "8:00am", state: "next" };
    expect(starter(next, "jng")).toMatchObject({ points: undefined, series: [{ ...coming, opponent: "DK" }] });
    expect(next.series.at(-1)).toMatchObject({ ...coming, home: "GEN", away: "DK" });
    expect(next.live).toBeUndefined();
  });
});

describe("the week's figures (spec/12, Points; #758)", () => {
  const [first, ...rest] = GAMES.series;
  const other = (key: string, points: number) => ({ ...first!.picks[0]!, key, points });
  /** Zeka and Gumayusi, whom you don't own, score too. */
  const more = { series: [{ ...first!, picks: [...first!.picks, other("player:Zeka", 10), other("player:Gumayusi", 12)] }, ...rest] };
  const figures = { ...FIGURES, picks: [...FIGURES.picks, { key: "player:Zeka", points: 0, effectiveOwnership: 0.405, counting: 4 }] };
  const yours = (read: ReturnType<typeof data>) => read.yourWeek.map(({ label, name, points, ownedPct }) => [label, name, points, ownedPct]);

  test("the Average, the Highest with nobody's page to open yet, and the Perfect score", () => {
    const read = data({}, {}, [], [], FIGURES);
    expect(read).toMatchObject({ average: 21, highest: { points: 44, by: "e1" }, perfect: 61 });
    expect(starter(read, "mid").captain).toEqual({ before: 9, by: 1.5 });
    expect(data({}, {}, [], [], { ...FIGURES, average: null, captain: null, highest: null, perfect: null })).toMatchObject({ average: null, highest: null, perfect: null });
  });

  test("Your week: Stars with the Captain's ×1.5 in, the Flop, and Killers from those you don't own, each listed by points", () => {
    expect(yours(data({}, more, [], [], figures))).toEqual([
      ["Star", "Faker", 13, 95], ["Star", "Zeus", 7, 31], ["Star", "T1", 4, 20],
      ["Flop", "T1", 4, 20],
      ["Killer", "Gumayusi", 12, 0], ["Killer", "Zekka", 10, 41],
    ]);
  });

  test("only those who have played are in it, and it waits for the week's figures", () => {
    const none = data({}, { series: [] }, [], [], FIGURES);
    expect(none.yourWeek).toEqual([]);
    expect(data({}, more).yourWeek).toEqual([]);
    const boosted = yours(data({ buff: { effect: "benchBoost" } }, more, [], [], figures));
    expect(boosted.filter(([label]) => label === "Star").map(([, name]) => name)).toEqual(["Zeus", "Bidi", "T1"]);
  });

  test("a pick nobody can name goes by his id, and says so in the log", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const nameOf = namesFrom(MY_WEEK, ON_SALE);
    expect([nameOf("player:Zeka"), logged.mock.calls.length]).toEqual(["Zekka", 0]);
    expect(nameOf("player:Nobody")).toBe("Nobody");
    expect(logged).toHaveBeenCalledWith(expect.stringContaining("player:Nobody"));
    logged.mockRestore();
  });
});

describe("your leagues", () => {
  const PUB: MyLeague = { id: "pub" as Id<"leagues">, kind: "private", size: 3, name: "Pub League", code: "PUB123", startGameweek: 1, maker: false };

  test("Overall is the head's: its tier, rank and move, with both gaps in points; every other league keeps its rank and move", () => {
    const read = leaguesOf([LEAGUE, PUB], () => TABLE);
    expect(read.overall).toMatchObject({ rank: 2, move: 1 });
    expect(read.overall?.tier).toEqual({ tier: "grandmaster", division: null });
    expect(read.leagues).toMatchObject([{ rank: "2nd", move: 1 }]);
    expect(read.tierGaps).toEqual(TABLE.tierGaps);
  });

  test("until gameweek 1 is final, your rank with no tier or gaps (Craig, 23 Dec 2026)", () => {
    const underWay: TablePage = { league: TABLE.league, week: TABLE.week, size: TABLE.size, runs: [], rows: TABLE.rows.map((row) => ({ ...row, hasTier: false })) };
    expect(leaguesOf([LEAGUE], () => underWay)).toEqual({ overall: { tier: { tier: "unranked" }, rank: 2, move: 1 }, leagues: [], tierGaps: { promote: null, demote: null } });
  });

  test("no rank before a table holds you, and while it loads: Unranked in the head, a dash in a league's row", () => {
    for (const table of [undefined, null, { league: TABLE.league, week: null, rows: [], size: 0, runs: [] }]) {
      expect(leaguesOf([LEAGUE, PUB], () => table)).toMatchObject({ overall: { tier: { tier: "unranked" }, rank: null, move: null }, leagues: [{ rank: "—", move: null }], tierGaps: { promote: null, demote: null } });
    }
  });
});

const server = vi.hoisted(() => ({ mine: undefined as unknown, games: undefined as unknown, figures: null as unknown, asked: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":hasTeam")) return true;
    if (name.endsWith(":myLeagues")) return { leagues: [LEAGUE] };
    if (name.endsWith(":playedGames")) return server.games;
    if (name.endsWith(":weekFigures")) return server.figures;
    if (name.endsWith(":perfectRules")) return null;
    if (name.endsWith(":frontDoor")) return { picks: ON_SALE };
    if (name.endsWith(":liveGames") || name.endsWith(":weekSchedule")) return [];
    server.asked.push((args as { gameweek?: number }).gameweek);
    return server.mine;
  },
  useQueries: () => ({ overall: TABLE }),
}));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  afterEach(() => vi.restoreAllMocks());
  beforeEach(() => {
    stubStorage(keptStorage() as Storage);
    Object.assign(server, { mine: MINE, games: GAMES, figures: null, asked: [] });
  });
  const page = async (path: string = PATHS.points) => plain(await htmlAt(path, { ...NO_SIGN_IN, signedIn: true }));

  test("shows the manager's own team, week and points, and no made-up figure", async () => {
    const out = await page();
    expectInOrder(out, ["Points", "Sam's Nine", "LCK Cup Week 3", "Average", "—", "Highest", "—", WORDS.perfect, "—", "18", "Not final", "−6 pts 1 extra transfer", "Bidi", "9 × 1.5", "Overall"]);
    for (const absent of [WORDS.didntPlay, WORDS.yourWeek, "kkOma", "Baron Steal", "샘"]) expect(out).not.toContain(absent);
  });

  test("with the week's figures: the Average, the Highest opening its manager's team that week, and Your week", async () => {
    server.figures = FIGURES;
    expectInOrder(await page(), ["Average", "21", "Highest", "44", WORDS.perfect, "61", WORDS.yourWeek, "Star", "Faker", "95%"]);
    expect(await htmlAt(PATHS.points, { ...NO_SIGN_IN, signedIn: true })).toContain('/manager/e1?week=3"');
  });

  test("the address's week is the one asked for: none for the latest, and never one for an address that is no number", async () => {
    await page();
    await page("/points/2");
    await page("/points/nobody");
    expect([...new Set(server.asked)]).toEqual([undefined, 2, 0]);
  });

  test("spec/03: a week with no team saved for its split scored zero: its rows stand empty, with no Stars or Flop of his own", async () => {
    server.mine = { ...MINE, week: { ...MY_WEEK, gameweek: 4, split: 2, squad: { starters: [], bench: [] }, armband: { captain: "" }, hits: 0, names: [] } };
    server.figures = { ...FIGURES };
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "Week 4", "Average", "21", "Highest", "44", "0", "Top", "Coach", "Bench"]);
    expect(out).not.toMatch(/Stars|FlopT|played ·|to play/);
    expect((await htmlAt(PATHS.points, { ...NO_SIGN_IN, signedIn: true })).match(/squad-table__row--shut/g)).toHaveLength(9);
  });

  test("a week that isn't the team's says so with the latest, and a team before its first deadline has no points yet", async () => {
    server.mine = { ...MINE, week: null };
    expectInOrder(await page("/points/9"), [WORDS.noWeek, "Week 4"]);
    server.mine = { ...MINE, weeks: null, week: null };
    expectInOrder(await page(), [WORDS.noPoints, "Pick Team"]);
  });

  test("loading until both reads are in", async () => {
    server.games = undefined;
    const out = await page();
    expect(out).not.toContain("Sam's Nine");
    expect(out).not.toContain("Average");
  });

  test("a finished week says who didn't play, on his slot and in his week", () => {
    const out = text(<PointsPage view="slots" data={{ ...data({}, { final: true }), leagues: [], tierGaps: { promote: null, demote: null } }} open="Canyon" />);
    expect(out).toContain(`Canyon${WORDS.didntPlay}—`);
    expectInOrder(out, ["24Final", "Bench", `${WORDS.didntPlay}—Full card ›`]);
  });
});
