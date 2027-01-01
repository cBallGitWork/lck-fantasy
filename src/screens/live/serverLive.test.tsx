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
import { nextSeries, panelOf } from "./server";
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
    expect(panel.series).toEqual({ home: "GEN", away: "DK" });
    expect(panel.players).toEqual([expect.objectContaining({ name: "Canyon", games: [5, 3], liveGame: true, kda: "3/0/2", points: 8 })]);
    expect(panel.rest.map(({ name, points }) => [name, points])).toEqual([["Zeus", 7], ["Faker", 13], ["Ruler", undefined], ["Delight", undefined], ["Siwoo", undefined], ["T1", 4]]);
  });

  test("the Captain's sum is his week before the multiplier, and a rest row lists his team's series by day, the result from his side, then the one to come", () => {
    const toCome: WeekSeries = { ...LISTED, id: "m2", teams: ["T1", "DK"], wins: undefined, games: [] };
    const panel = panelOf(MY_WEEK, weekOf([read("x2", 3, false)], [LISTED, toCome]), FIGURES, ZONE);
    expect(panel.rest.find(({ name }) => name === "Faker")).toMatchObject({ mark: "C", points: 13, sum: { before: 9, by: 1.5 }, series: [{ day: "Wed 13 Jan", opponent: "HLE", score: [2, 1] }, { day: "Fri 15 Jan", opponent: "DK" }] });
    expect(panel.rest.find(({ name }) => name === "Zeus")).toMatchObject({ series: [{ day: "Wed 13 Jan", opponent: "T1", score: [1, 2] }] });
    expect(panel.rest.find(({ name }) => name === "Zeus")?.sum).toBeUndefined();
  });

  test("a rest row never reads a live series' running score as a result: his team's live series, with no pick of his in it, is a day and the other team", () => {
    const panel = panelOf(MY_WEEK, weekOf([read("x2", 3, false)], [LISTED]), FIGURES, ZONE);
    expect(panel.series).toEqual({ home: "GEN", away: "DK" });
    expect(panel.rest.find(({ name }) => name === "Siwoo")?.series).toEqual([{ day: "Fri 15 Jan", opponent: "GEN" }]);
  });

  test("with nothing live, the last series played, a coach's points for the win, and a dash for a game sat out", () => {
    const games = weekOf([]);
    const [first] = games.series;
    const zeusOut = { ...games, series: [{ ...first!, picks: first!.picks.map((pick) => (pick.key === "player:Zeus" ? { ...pick, games: [{ ...pick.games[0]!, game: 3 }] } : pick)) }] };
    const panel = panelOf(MY_WEEK, zeusOut, FIGURES, ZONE);
    expect(panel.players).toMatchObject([{ name: "Zeus", games: [null, null, 7] }, { name: "Faker", games: [4, 1, 5], mark: "C" }, { name: "T1", result: 3 }]);
    expect(panel.players.some((player) => player.liveGame)).toBe(false);
  });

  test("before the week's first series it is the nine alone", () => {
    const panel = panelOf(MY_WEEK, shownWeek({ final: false, series: [] }, [], [LISTED], 2), null, ZONE);
    expect(panel.week).toMatchObject({ average: null, highest: null });
    expect(panel).toMatchObject({ series: undefined, players: [] });
    expect(panel.rest).toHaveLength(7);
  });
});

test("the next series: its day in full, its time and what is left; one in a later gameweek has no week", () => {
  const next = { id: "m1", startsAt: FRIDAY, teams: ["GEN", "DK"] as [string, string], bestOf: 3 };
  expect(nextSeries(next, MY_WEEK, "Europe/London", FRIDAY - MS_PER_DAY - 20 * MS_PER_MINUTE)).toEqual({
    home: "GEN", away: "DK", day: "Friday 15 Jan", stage: "LCK Cup Week 3", bestOf: 3, local: "8:00am", countdown: { days: 1, hours: 0, minutes: 20 },
  });
  expect(nextSeries(next, undefined, "Europe/London", FRIDAY + MS_PER_DAY)).toMatchObject({ stage: undefined, countdown: { days: 0, hours: 0, minutes: 0 } });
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
    expectInOrder(out, ["Sam's Nine", "LCK Cup Week 3", "GEN", "1–0", "DK", "Game 2 · Best of 3", "Average", "21", "Your week", "21", "Not final", "Highest", "44", "Canyon", "G2 3", "3/0/2", "Rest of your week", "T1 Faker", "13/01 v HLE 2–1", "13", "9 × 1.5"]);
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
    expectInOrder(await page(), ["KT", "2–0", "DNS", "Not final", WORDS.lastSeries, "Next", "Friday", "LCK Cup Week 3", "GEN", "DK", "1h30m"]);
  });

  test("#1065: the last series keeps its length once its stats are stored, from the league page, and in a final week from its score", async () => {
    const stored: WeekSeries = { id: "m0", teams: ["KT", "DNS"], startsAt: WEDNESDAY + MS_PER_DAY, wins: [2, 0], bestOf: 3, over: true, games: [] };
    server.schedule = { 3: [stored, { ...LISTED, wins: undefined }] };
    expect(await page()).toContain(`${WORDS.lastSeries} · Thursday 14 Jan · Best of 3`);
    server.played = { ...GAMES, final: true };
    expect(await page()).toContain(`${WORDS.lastSeries} · Thursday 14 Jan · Best of 3`);
  });

  test("#1217: one called off on the day is never counted down to, its start gone: the next is the one with a start still ahead", async () => {
    const calledOff: WeekSeries = { id: "m9", teams: ["BRO", "NS"], startsAt: FRIDAY - 3 * 60 * MS_PER_MINUTE, wins: undefined, bestOf: 3, over: true, games: [] };
    server.schedule = { 3: [calledOff, { ...LISTED, wins: undefined }] };
    const html = await page();
    expectInOrder(html, ["Next", "Friday", "GEN", "DK", "1h30m"]);
    expect(html).not.toContain("BRO");
  });

  test("#1302: one simply late, 10 minutes past its start with no reading, is still the next series, at 0 minutes, ahead of a later one", async () => {
    const late: WeekSeries = { id: "m8", teams: ["BRO", "NS"], startsAt: FRIDAY - 100 * MS_PER_MINUTE, wins: undefined, bestOf: 3, over: false, games: [] };
    server.schedule = { 3: [late, { ...LISTED, wins: undefined }] };
    const html = await page();
    expectInOrder(html, ["Next", "BRO", "NS", "0m"]);
    expect(html).not.toContain("1h30m");
  });

  test("the week's series all played: the next gameweek's first", async () => {
    server.schedule = { 4: [LISTED] };
    expectInOrder(await page(), ["Next", "Friday", "Best of 3", "GEN", "DK"]);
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
    expectInOrder(out, [WORDS.lastSeries, "Next", "Friday", "LCK Cup Week 3", "GEN", "DK", "1h30m", WORDS.noPoints, "Pick Team"]);
    expect(out).not.toMatch(/Your week|Canyon/);
    server.mine = undefined;
    expect(await htmlAt(PATHS.live, { ...NO_SIGN_IN, signedIn: true })).toContain("state-loading__bar");
  });
});
