// @vitest-environment node
// The Series page on a deployment (spec/12, Series page; #515): one series of the week, and your points from it.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { LiveGame, WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { SeriesPlace } from "../../../convex/gameweeks/seriesPage";
import { MS_PER_DAY } from "../../../shared/time";
import { LINE } from "../../fixtures/games";
import { NO_SIGN_IN } from "../../parts";
import { seriesAt, shownWeek, type PlayedGames } from "../../server/liveWeek";
import type { OnSale } from "../../server/week";
import { GAMES, MINE, MY_WEEK, WEDNESDAY } from "../../testing/playedWeek";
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
  return viewOf(seriesAt(week, place.teams, place.startsAt)!, { place, week, mine: MY_WEEK, onSale: ON_SALE, zone: "Europe/London", ...more });
};
const played = (view: ReturnType<typeof read>) => view.series as PlayedSeries;

describe("a series over", () => {
  test("when it was, its score and records, and each game's winner and length", () => {
    const view = read(PLACE);
    expect(view.state).toBe("final");
    expect(played(view)).toMatchObject({
      when: { competition: "Split 1", week: 3, day: "Wed", date: "13 Jan", local: "8:00am", format: undefined },
      score: [1, 2],
      games: [{ winner: "T1", length: "30:00" }, { winner: "HLE" }, { winner: "T1" }],
      home: { code: "HLE", name: "Hanwha Life", record: "3–1" }, away: { code: "T1", record: "4–0" },
    });
  });

  test("a player's games in their columns, a dash where he sat out, his lines, and your own marked", () => {
    const { home, away } = played(read(PLACE));
    expect(home.players).toEqual([{ id: "zeus", name: "Zeus", mine: true, role: "top", total: 7, games: [expect.objectContaining({ points: 7, played: "mid" }), null, null] }]);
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

const reading = (id: string, finished: boolean): LiveGame => ({
  id, state: finished ? "finished" : "polling",
  reading: { startedAt: FRIDAY, lengthSeconds: 860, finished, teams: ["GEN", "DK"], picks: [{ key: "player:Canyon", team: "GEN", points: 3, lines: [], player: { role: "jungle", champion: "Vi", kda: [3, 0, 2], multikill: 0 } }] },
});

test("live: the game in play by its clock, one over with its winner once known", () => {
  const view = read(GEN_DK, GAMES, [reading("x1", true), reading("x2", false)], [LISTED]);
  expect(view.state).toBe("live");
  expect(played(view)).toMatchObject({ when: { format: "Bo3" }, score: [1, 0], games: [{ winner: "GEN" }, { clock: "14:20" }], line: { you: 6 } });
  const unsaid = read(GEN_DK, GAMES, [reading("x1", true)], [{ ...LISTED, wins: undefined }]);
  expect(played(unsaid).games).toEqual([{ winner: null, length: "14:20" }]);
});

test("to come: both rosters off the week's list, yours marked", () => {
  const view = read(GEN_DK, GAMES, [], [LISTED]);
  expect(view).toMatchObject({
    state: "next",
    series: {
      when: { format: "Bo3", day: "Fri", local: "8:00am" },
      home: { players: [{ name: "Canyon", role: "jng", mine: true }, { name: "Chobby", role: "mid" }], coach: { id: "gen", name: "Ryu" } },
      away: { players: [{ name: "Siwoo", role: "top", mine: true }] },
    },
  });
});

const server = vi.hoisted(() => ({ place: undefined as unknown, asked: [] as string[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    server.asked.push(name);
    if (name.endsWith(":seriesPlace")) return server.place;
    if (name.endsWith(":frontDoor")) return { picks: ON_SALE };
    if (name.endsWith(":playedGames")) return GAMES;
    if (name.endsWith(":liveGames")) return [];
    if (name.endsWith(":weekSchedule")) return [LISTED];
    if (name.endsWith(":myWeekPoints")) return MINE;
    return undefined;
  },
}));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => Object.assign(server, { place: PLACE, asked: [] }));
  const page = async (signedIn = true) => plain(await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn, signedOut: !signedIn }));

  test("your line beside the series, with no Average or effective ownership until the server keeps them", async () => {
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "HLE", "1–2", "T1", "Final", "You 20", "Game 1", "T1 won", "30:00", "Gold lead", "Faker"]);
    for (const absent of [WORDS.average, "EO", WORDS.vod]) expect(out).not.toContain(absent);
  });

  test("a visitor sees the series with no You, and the server isn't asked for a team", async () => {
    const out = await page(false);
    expect(out).toContain("T1 won");
    expect(out).not.toContain("You ");
    expect(server.asked.some((name) => name.endsWith(":myWeekPoints"))).toBe(false);
  });

  test("before it starts, both rosters and Watch; a series there is none of says so; loading until the server answers", async () => {
    server.place = GEN_DK;
    expectInOrder(await page(), ["GEN", "DK", "Bo3", "Fri 15 Jan", WORDS.watch, "Canyon", "Chobby", "Ryu"]);
    server.place = null;
    expectInOrder(await page(), [WORDS.noSuchSeries, WORDS.hub]);
    server.place = undefined;
    expect(await htmlAt("/series/s1", { ...NO_SIGN_IN, signedIn: true })).toContain("state-loading__bar");
  });
});
