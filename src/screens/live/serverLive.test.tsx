// @vitest-environment node
// Live on a deployment (spec/12, Live; #515): the manager's own week beside the series being played.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { LiveGame, WeekSeries } from "../../../convex/gameweeks/liveWeek";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../../shared/time";
import { NO_SIGN_IN } from "../../parts";
import { PATHS } from "../../paths";
import { shownWeek } from "../../server/liveWeek";
import { FIGURES, GAMES, MINE, MY_WEEK, WEDNESDAY } from "../../testing/playedWeek";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { keptStorage, stubStorage } from "../../testing/storage";
import { lastSeries, liveBug, nextSeries, panelOf, playingSeries, weekAfter } from "./server";
import { WORDS } from "./words";
import { STREAMS } from "../../fixtures/streams";

const FRIDAY = WEDNESDAY + 2 * MS_PER_DAY;
const LISTED: WeekSeries = { id: "m1", teams: ["GEN", "DK"], startsAt: FRIDAY, wins: [1, 0], bestOf: 3, over: false, games: [{ id: "x1", number: 1 }, { id: "x2", number: 2 }] };
const read = (id: string, points: number, finished: boolean, state: LiveGame["state"] = finished ? "finished" : "polling"): LiveGame => ({
  id, state,
  reading: { startedAt: FRIDAY, lengthSeconds: 860, finished, teams: ["GEN", "DK"], picks: [{ key: "player:Canyon", team: "GEN", points, lines: [], linePoints: {}, player: { role: "jungle", champion: "Vi", kda: [3, 0, 2], multikill: 0 } }] },
});
const weekOf = (live: LiveGame[], schedule: WeekSeries[] = []) => shownWeek(GAMES, live, schedule, MY_WEEK.rules.bestGames);

const ZONE = "Europe/London";

describe("the panel", () => {
  test("who scores for you in the live series, each game's points and his K/D/A, and the rest of your nine who count", () => {
    const panel = panelOf(MY_WEEK, weekOf([read("x1", 5, true), read("x2", 3, false)], [LISTED]), FIGURES, ZONE);
    expect(panel.week).toEqual({ week: 3, total: 18 + 8, average: 21, highest: { points: 44, by: "e1" }, notFinal: true });
    expect(panel.players).toEqual([expect.objectContaining({ name: "Canyon", points: 8, playing: { game: 2, champion: "Vi", kda: "3/0/2", line: undefined } })]);
    expect(panel.players[0]!.series).toEqual([{ day: "Fri 15 Jan", opponent: "DK", games: [{ points: 5, counted: true }, { points: 3, counted: true }] }]);
    expect(panel.rest.map(({ name, points }) => [name, points])).toEqual([["Zeus", 7], ["Faker", 13], ["Ruler", undefined], ["Delight", undefined], ["Siwoo", undefined], ["T1", 4]]);
  });

  test("the Captain's sum is his week before the multiplier, and a rest row lists his team's series by day, the result from his side, then the one to come", () => {
    const toCome: WeekSeries = { ...LISTED, id: "m2", teams: ["T1", "DK"], wins: undefined, games: [] };
    const panel = panelOf(MY_WEEK, weekOf([read("x2", 3, false)], [LISTED, toCome]), FIGURES, ZONE);
    expect(panel.rest.find(({ name }) => name === "Faker")).toMatchObject({ mark: "C", points: 13, sum: { before: 9, by: 1.5 }, series: [{ day: "Wed 13 Jan", opponent: "HLE", score: [2, 1], points: 9 }, { day: "Fri 15 Jan", opponent: "DK", local: "8:00am" }] });
    expect(panel.rest.find(({ name }) => name === "Zeus")).toMatchObject({ series: [{ day: "Wed 13 Jan", opponent: "T1", score: [1, 2], points: 7 }] });
    expect(panel.rest.find(({ name }) => name === "Zeus")?.sum).toBeUndefined();
  });

  test("a rest row never reads a live series' running score as a result: his team's live series, with no pick of his in it, is a day and the other team", () => {
    const panel = panelOf(MY_WEEK, weekOf([read("x2", 3, false)], [LISTED]), FIGURES, ZONE);
    expect(panel.rest.find(({ name }) => name === "Siwoo")?.series).toEqual([{ day: "Fri 15 Jan", opponent: "GEN", games: [] }]);
  });

  test("a game of a live series he sat out is a null, and a dropped one isn't counted", () => {
    const week = weekOf([read("x2", 3, false)], [LISTED]);
    const live = playingSeries(week)!;
    const [canyon] = live.picks;
    const sat = { ...week, series: week.series.map((one) => (one === live ? { ...live, picks: [{ ...canyon!, games: [{ ...canyon!.games[0]!, game: 3, counted: false }] }] } : one)) };
    expect(panelOf(MY_WEEK, sat, FIGURES, ZONE).players[0]!.series[0]!.games).toEqual([{ points: null, counted: false }, { points: null, counted: false }, { points: 3, counted: false }]);
  });

  test("with nothing live nobody is playing: all of them in one list, a coach's points for the series with the win's in", () => {
    const panel = panelOf(MY_WEEK, weekOf([]), FIGURES, ZONE);
    expect(panel.players).toEqual([]);
    expect(panel.rest).toHaveLength(7);
    expect(panel.rest.some(({ playing }) => playing)).toBe(false);
    expect(panel.rest.find(({ name }) => name === "T1")?.series[0]).toMatchObject({ score: [2, 1], points: 4 });
  });

  test("the line worth most in the game he is playing", () => {
    const game = read("x2", 3, false);
    const scored = { ...game, reading: { ...game.reading!, picks: [{ ...game.reading!.picks[0]!, lines: ["kills", "deaths", "firstBlood"] as const, linePoints: { kills: 2, deaths: -1, firstBlood: 1 } }] } } as unknown as LiveGame;
    expect(panelOf(MY_WEEK, weekOf([scored], [LISTED]), FIGURES, ZONE).players[0]!.playing?.line).toEqual({ word: "Kills", points: 2 });
  });

  test("before the week's first series it is the nine alone", () => {
    const panel = panelOf(MY_WEEK, shownWeek({ final: false, series: [] }, [], [LISTED], 2), null, ZONE);
    expect(panel.week).toMatchObject({ average: null, highest: null });
    expect(panel.players).toEqual([]);
    expect(panel.rest).toHaveLength(7);
  });
});

test("the next series: its day, its time, what is left, and the others of its day, never one called off", () => {
  const next = { id: "m1", startsAt: FRIDAY, teams: ["GEN", "DK"] as [string, string], bestOf: 3 };
  const later = { id: "m2", startsAt: FRIDAY + 150 * MS_PER_MINUTE, teams: ["BRO", "NS"] as [string, string] };
  const toCome = [next, later, { ...later, id: "m3", over: true as const }, { ...later, id: "m4", startsAt: FRIDAY + MS_PER_DAY }];
  expect(nextSeries(next, { toCome }, 3, ZONE, FRIDAY - MS_PER_DAY - 20 * MS_PER_MINUTE)).toEqual({
    id: "m1", week: 3, home: "GEN", away: "DK", day: "Fri 15 Jan", bestOf: 3, local: "8:00am", countdown: { days: 1, hours: 0, minutes: 20 }, today: false,
    also: [expect.objectContaining({ id: "m2", day: "Fri 15 Jan", local: "10:30am", home: "BRO", away: "NS", state: "next" })],
  });
  expect(nextSeries(next, { toCome }, 3, ZONE, FRIDAY + MS_PER_MINUTE)).toMatchObject({ today: true, countdown: { days: 0, hours: 0, minutes: 0 } });
});

test("the head's series: the clock of the game being played, and each game over with its winner and length; no clock with the feed down", () => {
  const live = (games: LiveGame[]) => liveBug(playingSeries(weekOf(games, [LISTED]))!, "LCK Cup Week 3");
  expect(live([read("x1", 5, true), read("x2", 3, false)])).toEqual({ home: "GEN", away: "DK", score: [1, 0], bestOf: 3, stage: "LCK Cup Week 3", game: 2, clock: "14:20", played: [{ game: 1, winner: "GEN", clock: "14:20" }] });
  expect(live([read("x1", 5, true)])).toMatchObject({ game: 2, played: [{ game: 1 }] });
  expect(live([read("x1", 5, true)]).clock).toBeUndefined();
  expect(live([read("x2", 3, false, "down")]).clock).toBeUndefined();
});

test("the week after is the season's next gameweek, in its own split; past the season's last it keeps the split", () => {
  expect(weekAfter({ split: 1, gameweek: 2 })).toEqual({ split: 1, gameweek: 3 });
  expect(weekAfter({ split: 7, gameweek: 2 })).toEqual({ split: 1, gameweek: 3 });
  expect(weekAfter({ split: 1, gameweek: 99 })).toEqual({ split: 1, gameweek: 100 });
});

test("the last series: the week's latest two, the latest first", () => {
  const all = weekOf([]).series;
  expect(lastSeries(weekOf([]), ZONE).map(({ id }) => id)).toEqual(all.slice(-2).reverse().map(({ id }) => id));
});

const server = vi.hoisted(() => ({ mine: undefined as unknown, played: undefined as unknown, live: [] as unknown[], figures: null as unknown, schedule: {} as Record<number, unknown>, streams: [] as unknown[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const { finished, gameweek } = args as { finished?: boolean; gameweek?: number };
    const name = getFunctionName(query);
    if (name.endsWith(":hasTeam")) return true;
    if (name.endsWith(":playedGames")) return server.played;
    if (name.endsWith(":weekFigures")) return server.figures;
    if (name.endsWith(":liveGames")) return finished ? [] : server.live;
    if (name.endsWith(":streamList")) return server.streams;
    if (name.endsWith(":weekSchedule")) return server.schedule[gameweek!] ?? [];
    return server.mine;
  },
}));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => {
    stubStorage(keptStorage() as Storage);
    Object.assign(server, { mine: { ...MINE, simNow: FRIDAY - 90 * MS_PER_MINUTE }, played: GAMES, live: [], figures: FIGURES, schedule: {}, streams: STREAMS });
  });
  const page = async () => plain(await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true }));

  test("a series live: its score and game, your own total and players, and no made-up figure", async () => {
    server.live = [read("x2", 3, false)];
    server.schedule = { 3: [LISTED] };
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "LCK Cup Week 3", "GEN", "1–0", "DK", "Game 2 · Best of 3", "14:20", "Average", "21", "Your week", "21", "Not final", "Highest", "44", "Playing now", "Canyon", "G1 — G2 3", "Vi", "3/0/2", "Rest of your week", "T1 Faker", "9 × 1.5", "13", "13/01 v HLE W 2–1 9"]);
    expect(out).not.toContain(WORDS.downTitle);
    expect(out).not.toContain("kkOma");
    server.figures = null;
    expectInOrder(await page(), ["Average", "—", "Highest", "—", "Canyon"]);
  });

  test("spec/12, Live: the official English stream plays with sound, every stream live while the series is; with no stream kept, the dark block stands in", async () => {
    server.live = [read("x2", 3, false)];
    server.schedule = { 3: [LISTED] };
    const out = await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true });
    expect(out).toMatch(/<iframe class="live__embed" src="https:\/\/player\.twitch\.tv\/\?channel=lck&amp;parent=[^"]*muted=false"/);
    expect(out).not.toContain("live__chip--off");
    server.streams = [];
    const none = await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true });
    expect(none).not.toContain("<iframe");
    expect(none).toContain('class="live__screen on-plate" role="img"');
  });

  test("nothing live: every stream is off and none plays", async () => {
    server.schedule = { 3: [{ ...LISTED, wins: undefined }] };
    const out = await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true });
    expect(out).not.toContain("<iframe");
    expect(out.match(/live__chip--off/g)).toHaveLength(STREAMS.length);
  });

  test("the feed down says so and keeps the last reading", async () => {
    server.live = [read("x2", 3, false, "down")];
    server.schedule = { 3: [LISTED] };
    expectInOrder(await page(), ["Your week", "21", WORDS.downTitle, "Canyon"]);
  });

  test("nothing live: the next series and its countdown on the sim's clock, and the last one played", async () => {
    server.schedule = { 3: [{ ...LISTED, wins: undefined }] };
    expectInOrder(await page(), ["LCK Cup Week 3", "Not final", "Fri 15 Jan", "GEN", "1h30m", "DK", WORDS.lastSeries, "KT", "2–0", "DNS", WORDS.yours]);
  });

  test("#1217: one called off on the day is never counted down to, its start gone: the next is the one with a start still ahead", async () => {
    const calledOff: WeekSeries = { id: "m9", teams: ["BRO", "NS"], startsAt: FRIDAY - 3 * 60 * MS_PER_MINUTE, wins: undefined, bestOf: 3, over: true, games: [] };
    server.schedule = { 3: [calledOff, { ...LISTED, wins: undefined }] };
    const html = await page();
    expectInOrder(html, ["Fri 15 Jan", "GEN", "1h30m", "DK"]);
    expect(html).not.toContain("BRO");
  });

  test("#1302: one simply late, 10 minutes past its start with no reading, is still the next series, at 0 minutes, ahead of a later one", async () => {
    const late: WeekSeries = { id: "m8", teams: ["BRO", "NS"], startsAt: FRIDAY - 100 * MS_PER_MINUTE, wins: undefined, bestOf: 3, over: false, games: [] };
    server.schedule = { 3: [late, { ...LISTED, wins: undefined }] };
    const html = await page();
    expectInOrder(html, ["BRO", "0m", "NS"]);
    expect(html).not.toContain("1h30m");
  });

  test("the week's series all played: the next gameweek's first, its week in the stage and yours named over your points (fireteam, F108)", async () => {
    server.schedule = { 4: [LISTED] };
    const out = await page();
    expectInOrder(out, ["LCK Cup Week 4", "Your Week 3", "Fri 15 Jan", "Best of 3", "GEN", "DK"]);
    expect(out).not.toContain("LCK Cup Week 3");
  });

  test("a next series in your own week leaves your points as Your week", async () => {
    server.schedule = { 3: [{ ...LISTED, wins: undefined }] };
    const out = await page();
    expectInOrder(out, ["LCK Cup Week 3", "Your week"]);
    expect(out).not.toContain("Your Week 3");
  });

  test("spec/03: a week missed with no team for the split is a zero beside the series, and nobody of his", async () => {
    server.mine = { ...MINE, week: { ...MY_WEEK, squad: { starters: [], bench: [] }, armband: { captain: "" }, hits: 0, names: [] } };
    server.live = [read("x2", 3, false)];
    server.schedule = { 3: [LISTED] };
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "GEN", "1–0", "DK", "Your week", "0", "Not final"]);
    expect(out).not.toMatch(/Canyon|T1 Faker/);
  });

  test("#1059: before the team's first deadline, the region's live series, its stream and picker, with No points yet in the panel's place", async () => {
    server.mine = { ...MINE, weeks: null, week: null };
    server.live = [read("x2", 3, false)];
    server.schedule = { 3: [LISTED] };
    const html = await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true });
    expect(html).toMatch(/<iframe class="live__embed" src="https:\/\/player\.twitch\.tv\/\?channel=lck/);
    expect(html).not.toContain("live__chip--off");
    const out = plain(html);
    expectInOrder(out, ["Sam's Nine", "LCK Cup Week 3", "GEN", "1–0", "DK", "Game 2 · Best of 3", WORDS.noPoints, "Pick Team"]);
    expect(out).not.toMatch(/Your week|Canyon|Rest of your week/);
  });

  test("#1059: before the team's first deadline with nothing live, the next series and its countdown, with No points yet in the panel's place; loading until the server answers", async () => {
    server.mine = { ...MINE, simNow: FRIDAY - 90 * MS_PER_MINUTE, weeks: null, week: null };
    server.schedule = { 3: [{ ...LISTED, wins: undefined }] };
    const out = await page();
    expectInOrder(out, ["LCK Cup Week 3", "Fri 15 Jan", "GEN", "1h30m", "DK", WORDS.lastSeries, WORDS.noPoints, "Pick Team"]);
    expect(out).not.toMatch(/Your week|Canyon/);
    server.mine = undefined;
    expect(await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true })).toContain("state-loading__bar");
  });
});
