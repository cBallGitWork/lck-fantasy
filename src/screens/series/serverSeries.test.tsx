// @vitest-environment node
// The Series page on a deployment (spec/12, Series page; #515): one series of the week, and your points from it.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { LiveGame, WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { SeriesPlace } from "../../../convex/gameweeks/seriesPage";
import { MS_PER_DAY } from "../../../shared/time";
import { LINE } from "../../fixtures/games";
import { NO_SIGN_IN } from "../../parts";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { cardFinds } from "../../server/card";
import { pick as statsPick } from "../../server/card.fixture";
import { seriesAt, shownWeek, type PlayedGames } from "../../server/liveWeek";
import type { OnSale } from "../../server/week";
import { FIGURES, GAMES, MINE, MY_WEEK, WEDNESDAY } from "../../testing/playedWeek";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { viewOf, type SeriesReads } from "./server";
import type { PlayedSeries } from "./types";
import { WORDS } from "./words";

const FRIDAY = WEDNESDAY + 2 * MS_PER_DAY;
const PLACE: SeriesPlace = { gameweek: 3, split: 1, teams: ["HLE", "T1"], startsAt: WEDNESDAY, records: [[3, 1], [4, 0]], rules: { bestGames: 2 } };
const GEN_DK: SeriesPlace = { ...PLACE, teams: ["GEN", "DK"], startsAt: FRIDAY };
const LISTED: WeekSeries = { id: "m1", teams: ["GEN", "DK"], startsAt: FRIDAY, wins: [1, 0], bestOf: 3, over: false, games: [{ id: "x1", number: 1 }, { id: "x2", number: 2 }] };
const ON_SALE: OnSale = [
  { id: "Zeus", teamId: "HLE", role: "top", won: 1, name: "Zeus" },
  { id: "Canyon", teamId: "GEN", role: "jungle", won: 1, name: "Canyon" },
  { id: "Chovy", teamId: "GEN", role: "mid", won: 1, name: "Chobby" },
  { id: "GEN", teamId: "GEN", role: "coach", won: 1, name: "Ryu" },
  { id: "Siwoo", teamId: "DK", role: "top", won: 1, name: "Siwoo" },
];
const read = (place: SeriesPlace, games: PlayedGames = GAMES, live: LiveGame[] = [], schedule: WeekSeries[] = [], more: Partial<SeriesReads> = {}) => {
  const week = shownWeek(games, live, schedule, 2);
  return viewOf(seriesAt(week, place.teams, place.startsAt)!, { place, week, mine: MY_WEEK, held: new Set(), figures: null, onSale: ON_SALE, zone: "Europe/London", hasCard: () => true, ...more });
};
const played = (view: ReturnType<typeof read>) => view.series as PlayedSeries;

describe("a series over", () => {
  test("when it was, its score and records, and each game's winner and length", () => {
    const view = read(PLACE);
    expect(view.state).toBe("final");
    expect(played(view)).toMatchObject({
      // Stored, its length worked from its score, 1–2 (#1065).
      when: { competition: "LCK Cup", week: 3, day: "Wed 13 Jan", local: "8:00am", format: "Best of 3" },
      score: [1, 2],
      games: [{ winner: "T1", length: "30:00" }, { winner: "HLE" }, { winner: "T1" }],
      home: { code: "HLE", name: "Hanwha Life", record: "3–1" }, away: { code: "T1", record: "4–0" },
    });
    // The league page's length stands over the score's.
    const listed: WeekSeries = { id: "m0", teams: ["HLE", "T1"], startsAt: WEDNESDAY, wins: [1, 2], bestOf: 5, over: true, games: [] };
    expect(played(read(PLACE, GAMES, [], [listed])).when.format).toBe("Best of 5");
  });

  test("a player's games in their columns, a dash where he sat out, his lines, and your own marked", () => {
    const { home, away } = played(read(PLACE));
    expect(home.players).toEqual([{ id: "zeus", name: "Zeus", mine: true, stake: 1, role: "top", total: 7, games: [expect.objectContaining({ points: 7, played: "mid" }), null, null] }]);
    expect(away.players[0]).toMatchObject({ name: "Faker", role: "mid", total: 9, games: [{ kda: [6, 1, 9], lines: [LINE.gold, LINE.penta], counts: true }, { counts: false }, { points: 5 }] });
    expect(away.players[0]!.games[0]).not.toHaveProperty("played");
    expect(away.coach).toMatchObject({ name: "T1", total: 4, result: 3, games: [{ lines: [LINE.firstTower, LINE.baron], points: 1 }, { points: 0, counts: false }, { points: 0 }] });
  });

  test("a second player in a role came on for the first", () => {
    const [first, ...rest] = GAMES.series;
    const zeka = { ...first!.picks[1]!, key: "player:Zeka", games: first!.picks[1]!.games.slice(2) };
    const { away } = played(read(PLACE, { ...GAMES, series: [{ ...first!, picks: [zeka, ...first!.picks] }, ...rest] }));
    expect(away.players.map(({ name, sub }) => [name, sub])).toEqual([["Faker", undefined], ["Zeka", true]]);
  });

  test("You is your starters' and coach's points with no Captain's ×1.5, the bench under Bench Boost, and null with no team (Craig, 27 and 28 Nov 2026)", () => {
    expect(played(read(PLACE)).line).toEqual({ you: 7 + 9 + 4, average: null });
    const KT: SeriesPlace = { ...PLACE, teams: ["KT", "DNS"], startsAt: WEDNESDAY + MS_PER_DAY };
    expect(read(KT).state).toBe("notFinal");
    expect(played(read(KT)).line.you).toBe(0);
    expect(played(read(KT, GAMES, [], [], { mine: { ...MY_WEEK, buff: { effect: "benchBoost" } } })).line.you).toBe(6);
    expect(played(read(PLACE, GAMES, [], [], { mine: null })).line.you).toBeNull();
  });
});

describe("beside every other manager (spec/12, Series page; #758)", () => {
  const withFigures = (place: SeriesPlace, more: Partial<SeriesReads> = {}) => read(place, GAMES, [], [LISTED], { figures: FIGURES, ...more });

  test("the average manager's points from the series, no Captain's ×1.5 in, a visitor's too", () => {
    // Three have Zeus's 7, seven Faker's 9 and two the coach's 4: 92 over ten.
    expect(played(withFigures(PLACE)).line).toEqual({ you: 20, average: 9 });
    expect(played(withFigures(PLACE, { mine: null })).line).toEqual({ you: null, average: 9 });
  });

  test("each one's effective ownership and your stake: a Captain's 1.5, a starter's 1, 0 on the bench or not yours, none with no team", () => {
    const { home, away } = played(withFigures(PLACE));
    expect([home.players[0], away.players[0], away.coach, home.coach]).toMatchObject([{ eoPct: 31, stake: 1 }, { eoPct: 95, stake: 1.5 }, { eoPct: 20, stake: 1 }, { eoPct: 0, stake: 0 }]);
    const double = { ...MY_WEEK, buff: { effect: "doubleCaptain" as const, multiplier: 2 }, armband: { captain: "Faker", secondCaptain: "Zeus" } };
    expect(played(withFigures(PLACE, { mine: double })).home.players[0]).toMatchObject({ stake: 2 });
    expect(played(withFigures(PLACE, { mine: null })).home.players[0]).not.toHaveProperty("stake");
    const KT = { ...PLACE, teams: ["KT", "DNS"] as [string, string], startsAt: WEDNESDAY + MS_PER_DAY };
    expect(played(withFigures(KT)).home.players[0]).toMatchObject({ mine: true, eoPct: 0, stake: 0 });
  });

  test("before it starts, both rosters carry them", () => {
    expect(withFigures(GEN_DK)).toMatchObject({ state: "next", series: { home: { players: [{ name: "Canyon", eoPct: 40, stake: 1 }, { name: "Chobby", eoPct: 0, stake: 0 }] } } });
  });
});

type LivePicks = NonNullable<LiveGame["reading"]>["picks"];
const CANYON_LIVE: LivePicks = [{ key: "player:Canyon", team: "GEN", points: 3, lines: [], linePoints: {}, player: { role: "jungle", champion: "Vi", kda: [3, 0, 2], multikill: 0 } }];
const reading = (id: string, finished: boolean, picks: LivePicks = CANYON_LIVE): LiveGame => ({
  id, state: finished ? "finished" : "polling",
  reading: { startedAt: FRIDAY, lengthSeconds: 860, finished, teams: ["GEN", "DK"], picks },
});

test("live: the game in play by its clock, one over with its winner once known", () => {
  const view = read(GEN_DK, GAMES, [reading("x1", true), reading("x2", false)], [LISTED]);
  expect(view.state).toBe("live");
  expect(played(view)).toMatchObject({ when: { format: "Best of 3" }, score: [1, 0], games: [{ winner: "GEN" }, { clock: "14:20" }], line: { you: 6 } });
  const unsaid = read(GEN_DK, GAMES, [reading("x1", true)], [{ ...LISTED, wins: undefined }]);
  expect(played(unsaid).games).toEqual([{ winner: null, length: "14:20" }]);
});

/** Stats' season with everyone on sale and T1's, and no one else: a signing with no final series has no card. */
const STATS: SeasonStats = {
  picks: [...ON_SALE.map(({ id, teamId, role }) => statsPick(id, teamId, role)), statsPick("Faker", "T1", "mid"), statsPick("T1", "T1", "coach"), statsPick("HLE", "HLE", "coach")],
  weeks: [],
};

test("an unpriced signing in a series not yet final has no card, so his name is no link (#1280)", () => {
  const debut = reading("x2", false, [{ key: "player:Rookie", team: "DK", points: 2, lines: [], linePoints: {}, player: { role: "bot", champion: "Jinx", kda: [2, 0, 1], multikill: 0 } }]);
  const { home, away } = played(read(GEN_DK, GAMES, [reading("x1", true), debut], [LISTED], { hasCard: cardFinds(STATS) }));
  expect(away.players.find(({ name }) => name === "Rookie")).toMatchObject({ id: "rookie", noCard: true });
  expect(home.players.find(({ name }) => name === "Canyon")).not.toHaveProperty("noCard");
  // No season stored: nobody's card finds him.
  expect(cardFinds(null)({ id: "Canyon", teamId: "GEN", role: "jungle" })).toBe(false);
});

test("to come: both rosters off the week's list, yours marked", () => {
  const view = read(GEN_DK, GAMES, [], [LISTED]);
  expect(view).toMatchObject({
    state: "next",
    series: {
      when: { format: "Best of 3", day: "Fri 15 Jan", local: "8:00am" },
      home: { players: [{ name: "Canyon", role: "jng", mine: true }, { name: "Chobby", role: "mid" }], coach: { id: "gen", name: "Ryu" } },
      away: { players: [{ name: "Siwoo", role: "top", mine: true }] },
    },
  });
});

test("to come, before its week's deadline: yours are the nine you hold now; one over has nobody's (fireteam, F62)", () => {
  const now = { mine: null, held: new Set(["player:Siwoo", "coach:GEN", "player:Zeus"]) };
  expect(read(GEN_DK, GAMES, [], [LISTED], now)).toMatchObject({
    state: "next",
    series: { home: { players: [{ name: "Canyon" }, { name: "Chobby" }], coach: { mine: true } }, away: { players: [{ name: "Siwoo", mine: true }] } },
  });
  const marked = ({ series: { home, away } }: ReturnType<typeof read>) => [...home.players, home.coach, ...away.players, away.coach].filter(({ mine }) => mine).map(({ name }) => name);
  expect(marked(read(GEN_DK, GAMES, [], [LISTED], now))).toEqual(["Ryu", "Siwoo"]);
  expect(marked(read(PLACE, GAMES, [], [], now))).toEqual([]);
  // A week with a team of its own goes by that one, never by who is held now.
  expect(marked(read(GEN_DK, GAMES, [], [LISTED], { held: now.held }))).toEqual(["Canyon", "Siwoo"]);
});

const server = vi.hoisted(() => ({ mine: undefined as unknown, open: undefined as unknown, place: undefined as unknown, figures: null as unknown, stats: undefined as unknown, asked: [] as string[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    server.asked.push(name);
    if (name.endsWith(":seriesPlace")) return server.place;
    if (name.endsWith(":frontDoor")) return { picks: ON_SALE };
    if (name.endsWith(":playedGames")) return GAMES;
    if (name.endsWith(":weekFigures")) return server.figures;
    if (name.endsWith(":liveGames")) return [];
    if (name.endsWith(":weekSchedule")) return [LISTED];
    if (name.endsWith(":myWeekPoints")) return server.mine;
    if (name.endsWith(":myWeek")) return server.open;
    if (name.endsWith(":seasonStats")) return server.stats;
    return undefined;
  },
}));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => Object.assign(server, { mine: MINE, open: undefined, place: PLACE, figures: null, stats: STATS, asked: [] }));
  const page = async (signedIn = true) => plain(await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn, signedOut: !signedIn }));

  test("your line beside the series, with no Average or effective ownership before the week's figures are in", async () => {
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "HLE", "HLE 1, T1 2", "Final", "T1", "Game 1", "30:00", "You 20", "Best 2", "Faker"]);
    for (const absent of [WORDS.average, WORDS.eo, WORDS.vod]) expect(out).not.toContain(absent);
  });

  test("the Average once they are, and before a series each player's effective ownership and who to root for", async () => {
    server.figures = FIGURES;
    expectInOrder(await page(), ["Game 1", "You 20", "Average 9"]);
    server.place = GEN_DK;
    expectInOrder(await page(), ["Canyon", "Effective ownership 40%", "+0.6", "Chobby", "Effective ownership 0%"]);
  });

  test("before the first deadline your own are marked from the team you hold, and the page waits for it (fireteam, F62)", async () => {
    Object.assign(server, { place: GEN_DK, mine: { ...MINE, week: null }, open: { sells: [{ id: "Canyon", teamId: "GEN", role: "jungle", won: 1 }] } });
    const marks = async () => (await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true })).split('class="series__mine ').length - 1;
    expect(await marks()).toBe(1);
    server.open = null;
    expect(await marks()).toBe(0);
    server.open = undefined;
    expect(await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true })).toContain("state-loading__bar");
  });

  test("a visitor sees the series with no You, and the server isn't asked for a team", async () => {
    const out = await page(false);
    expect(out).toContain("HLE 1, T1 2");
    expect(out).not.toContain("You ");
    expect(server.asked.some((name) => name.endsWith(":myWeekPoints"))).toBe(false);
  });

  test("before it starts, both rosters and Watch; a series there is none of says so; loading until the server answers", async () => {
    server.place = GEN_DK;
    expectInOrder(await page(), ["Best of 3", "15 Jan", "GEN", WORDS.watch, "DK", "Canyon", "Chobby", "Ryu"]);
    server.place = null;
    expectInOrder(await page(), [WORDS.noSuchSeries, WORDS.hub]);
    server.place = undefined;
    expect(await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true })).toContain("state-loading__bar");
    // Loading until Stats' season answers who has a card (#1280).
    Object.assign(server, { place: PLACE, stats: undefined });
    expect(await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true })).toContain("state-loading__bar");
  });

  test("a name links to his card only where his card finds him (#1280)", async () => {
    const linked = await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true });
    expect(linked).toContain('href="/player/faker"');
    server.stats = { ...STATS, picks: STATS.picks.filter(({ id }) => id !== "Faker") };
    const unlinked = await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true });
    expect(unlinked).not.toContain('href="/player/faker"');
    expect(plain(unlinked)).toContain("Faker");
    expect(unlinked).toContain('href="/coach/t1"');
  });
});
