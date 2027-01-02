// @vitest-environment node
// Home on a deployment (spec/12, Home; #817): the manager's own team, week, leagues and deadline, nothing made up.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { LiveGame, WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { MyLeague } from "../../../convex/leagues/page";
import type { StandingsRow } from "../../../convex/leagues/standings";
import type { TablePage } from "../../../convex/leagues/tablePage";
import { SEASON_DATA } from "../../../shared/region";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../../shared/time";
import { NO_SIGN_IN } from "../../parts";
import { cardGo, PATHS } from "../../paths";
import { shownWeek } from "../../server/liveWeek";
import { splitName } from "../../server/week";
import { FIGURES, GAMES, MINE, MY_WEEK, WEDNESDAY } from "../../testing/playedWeek";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { cuzz, DEADLINE, ON_SALE, WEEK } from "../../testing/serverWeek";
import { keptStorage, stubStorage } from "../../testing/storage";
import type { FollowingData, SeriesItem } from "../following/feed";
import { FOLLOWING } from "../following/fixtures";
import { HOME_LIVE } from "./fixtures";
import { STREAMS as STORED_STREAMS } from "../../fixtures/streams";
import { COMPETITION_ID } from "../pick-team-signed-out/fixtures";
import { GUEST_SQUAD_KEY } from "../pick-team-signed-out/guestSquad";
import { homeOf, lineupOf, type HomeReads } from "./server";

const FRIDAY = WEDNESDAY + 2 * MS_PER_DAY;
const LISTED: WeekSeries = { id: "m1", teams: ["GEN", "DK"], startsAt: FRIDAY, wins: [1, 0], bestOf: 3, over: false, games: [{ id: "x1", number: 1 }, { id: "x2", number: 2 }] };
const NEXT_WEEK: WeekSeries = { id: "n1", teams: ["KT", "T1"], startsAt: DEADLINE + MS_PER_DAY, over: false, games: [] };
const reading: LiveGame = {
  id: "x2", state: "polling",
  reading: { startedAt: FRIDAY, lengthSeconds: 860, finished: false, teams: ["GEN", "DK"], picks: [{ key: "player:Canyon", team: "GEN", points: 3, lines: [], linePoints: {}, player: { role: "jungle", champion: "Vi", kda: [3, 0, 2], multikill: 0 } }] },
};
const FACTS: HomeReads["facts"] = {
  teamName: "Sam's Nine", simNow: DEADLINE - 90 * MS_PER_MINUTE, managers: [],
  deadlines: [{ split: 1, gameweek: 4, at: DEADLINE }, { split: 1, gameweek: 5, at: DEADLINE + 7 * MS_PER_DAY }, { split: 2, gameweek: 6, at: DEADLINE + 30 * MS_PER_DAY }],
  starFlop: { gameweek: 2, stars: [{ key: "player:Kiin", name: "Kiin", team: "GEN", points: 15, effectiveOwnership: 0.081 }], flops: [{ key: "player:Faker", name: "Faker", team: "T1", points: 2, effectiveOwnership: 0.62 }] },
};
/** The page has these from two reads: his own, clock and all, and the one every Home shares. */
const { starFlop, managers, ...OWN_FACTS } = FACTS;
const league = (id: string, more: object) => ({ id: id as Id<"leagues">, size: 3, ...more }) as MyLeague;
const LEAGUES = [league("o", { kind: "overall" }), league("t", { kind: "team", team: "T1" }), league("p", { kind: "private", name: "Pub League", code: "X", startGameweek: 1, maker: false })];
const row = (rank: number, mine = false): StandingsRow => ({ entry: `e${rank}` as Id<"entries">, rank, total: 0, mine, move: mine ? 1 : null, teamName: `Team ${rank}`, manager: null, country: "GB", week: 40, hasTier: true, chase: null });
const TABLE: TablePage = { league: { kind: "overall" }, week: 3, rows: [row(2, true)], size: 3, runs: [] };

const played = (live: LiveGame[] = [], schedule: WeekSeries[] = [], final = false): NonNullable<HomeReads["played"]> => ({ week: MY_WEEK, games: shownWeek({ ...GAMES, final }, live, schedule, 2), figures: FIGURES });
const NOBODY: FollowingData = { ...FOLLOWING, feed: [], following: [] };
const home = (more: Partial<HomeReads> = {}) =>
  homeOf({ facts: FACTS, played: played(), open: { week: WEEK, schedule: [NEXT_WEEK] }, onSale: ON_SALE, leagues: LEAGUES, tableOf: (id) => (id === "p" ? null : TABLE), following: NOBODY, streams: STORED_STREAMS, news: [], pickedStream: "x", now: DEADLINE - 90 * MS_PER_MINUTE, zone: "Europe/London", ...more });
const idle = (more: Partial<HomeReads> = {}) => {
  const data = home(more);
  if (data.state !== "idle") throw new Error("A series is live.");
  return data;
};

describe("the shapes", () => {
  test("the week: his own total as Points has it, its Average and Highest, and the last final week's star and flop", () => {
    expect(home().week).toEqual({
      week: 3, final: false, points: 18, average: 21, highest: 44, highestBy: "e1",
      starFlop: { week: 2, stars: [{ id: "Kiin", name: "Kiin", team: "GEN", go: cardGo("kiin", false), points: 15, eoPct: 8 }], flops: [{ id: "Faker", name: "Faker", team: "T1", go: cardGo("faker", false), points: 2, eoPct: 62, mine: true }] },
    });
    expect(home({ facts: { ...FACTS, starFlop: null } }).week).not.toHaveProperty("starFlop");
  });

  test("before the team's first week there are no points, and no rank before there is one", () => {
    const data = home({ played: null, tableOf: () => null });
    expect(data.week).toBeNull();
    expect(data.overall).toEqual({ tier: { tier: "unranked" }, rank: null, move: null });
    expect(data.leagues.map(({ rank }) => rank)).toEqual([null, null]);
  });

  test("Overall is the head's, the rest are listed", () => {
    const data = home();
    expect(data.overall).toMatchObject({ rank: 2, move: 1 });
    expect(data.leagues).toEqual([{ id: "t", name: "T1 supporters", rank: 2, move: 1 }, { id: "p", name: "Pub League", rank: null, move: null }]);
  });

  test("the split's rank goes in the head with Overall's, and nowhere when there is none", () => {
    const overallSplit = { name: "Split 2", rank: 4, move: -1 };
    expect(home({ overallSplit }).overallSplit).toEqual(overallSplit);
    expect(home()).not.toHaveProperty("overallSplit");
  });

  test("Following: the latest week's three newest series, each manager's points in it; nothing before one has ended", () => {
    const ended = (id: string): SeriesItem => ({ kind: "series", id, seriesId: `series-${id}`, manager: { id: "minji", team: "Minji's Mains" }, points: 24, home: "HLE", away: "T1", score: [1, 2], players: [] });
    const week = { week: 3, notFinal: true, cheerable: true, items: ["a", "b", "c", "d"].map(ended) };
    const { following } = home({ following: { ...NOBODY, feed: [week, { ...week, week: 2 }] } });
    expect(following).toMatchObject({ week: 3, final: false, cheerable: true });
    expect(following!.items.map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(following!.items[0]).toEqual({ id: "a", managerId: "minji", manager: "Minji's Mains", series: "HLE v T1", points: 24 });
    const moves = { kind: "deadline" as const, id: "m", manager: { id: "minji", team: "Minji's Mains" }, transfers: 1, swaps: [] };
    expect(home({ following: { ...NOBODY, feed: [{ ...week, items: [moves] }] } }).following).toBeNull();
    expect(home().following).toBeNull();
  });

  test("the deadline: what is left on the clock given, free transfers, the buff, and those after with a new split named", () => {
    expect(home().deadline).toMatchObject({ week: 4, countdown: { days: 0, hours: 1, minutes: 30 }, freeTransfers: 1, doubts: [], next: [{ week: 5 }, { week: 6, split: splitName(2) }] });
    expect(home().deadline!.next[0]).not.toHaveProperty("split");
    const boosted = { ...WEEK, buff: "Double Captain", transfers: { ...WEEK.transfers, unlimited: true } };
    expect(home({ open: { week: boosted, schedule: [] } }).deadline).toMatchObject({ freeTransfers: null, buff: { effect: "doubleCaptain", name: "Double Captain" } });
    const remade: typeof WEEK = { ...boosted, buff: "Remake", buffs: [...WEEK.buffs, { name: "Remake", effect: "freeTransfers", problems: [], playedIn: null }] };
    expect(home({ open: { week: remade, schedule: [] } }).deadline).toMatchObject({ freeTransfers: null, buff: { effect: "freeTransfers", name: "Remake" } });
    // The real season doesn't hold Limitless yet; the sim's does, and Home still tags it (#754).
    const limitless: typeof WEEK = { ...boosted, buff: "Limitless", buffs: [...WEEK.buffs, { name: "Limitless", effect: "limitless", problems: [], playedIn: null }] };
    expect(home({ open: { week: limitless, schedule: [] } }).deadline).toMatchObject({ freeTransfers: null, buff: { effect: "limitless", name: "Limitless", does: "No budget or team cap for one week" } });
    expect(home({ open: null }).deadline).toBeNull();
  });
  test("the week being played until it is final, then the one being picked for", () => {
    const now = idle({ played: played([], [{ ...LISTED, wins: undefined }]) });
    expect(now).toMatchObject({ lineupWeek: 3, series: { week: 3 } });
    expect(now.series.rows.map(({ home: a, away: b, state }) => [a, b, state])).toEqual([["HLE", "T1", "final"], ["KT", "DNS", "notFinal"], ["GEN", "DK", "next"]]);
    // His Captain that week, and his opponents in it.
    expect(now.lineup.find(({ slot }) => slot === "mid")).toMatchObject({ name: "Faker", go: cardGo("faker", false), mark: "C", opponents: ["HLE"] });
    expect(now.lineup.find(({ slot }) => slot === "coach")?.go).toEqual(cardGo("t1", true));
    expect(now.bench[0]).toMatchObject({ name: "Bidi", opponents: ["DNS"] });

    const next = idle({ played: played([], [], true) });
    expect(next).toMatchObject({ lineupWeek: 4, series: { week: 4, rows: [{ home: "KT", away: "T1", state: "next" }] } });
    expect(next.lineup.find(({ slot }) => slot === "bot")).toMatchObject({ name: "Ruler", mark: "C", opponents: [] });
    expect(next.lineup.find(({ slot }) => slot === "flex")).toMatchObject({ plays: "top" });
  });

  test("the buff on the lineup is its own week's: a coach buff's multiplier on the coach, Double Captain's two Captains", () => {
    // No 2027 buff multiplies the coach (spec/06), so the season is lent one.
    const held = SEASON_DATA.settings.buffs;
    onTestFinished(() => void (SEASON_DATA.settings.buffs = held));
    SEASON_DATA.settings.buffs = [...held, { name: "Coach Diff", effect: "coachMultiplier", multiplier: 3, perSplit: 1 }];
    const week = (more: object) => ({ ...played(), week: { ...MY_WEEK, ...more } });
    const diff = idle({ played: week({ buff: { effect: "coachMultiplier", multiplier: 3 } }) });
    expect(diff.lineup.find(({ slot }) => slot === "coach")).toMatchObject({ times: 3 });
    expect([diff.lineupBuff?.name, diff.week?.buff, diff.deadline?.buff]).toEqual(["Coach Diff", "Coach Diff", undefined]);
    const double = idle({ played: week({ buff: { effect: "doubleCaptain", multiplier: 2 }, armband: { captain: "Faker", secondCaptain: "Zeus" } }) });
    expect(double.lineup.filter(({ mark }) => mark === "C").map(({ name }) => name)).toEqual(["Zeus", "Faker"]);
  });

  test("a buff played before the season dropped it: Home still opens without it, and says so in the console", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => logged.mockRestore());
    const now = idle({ played: { ...played(), week: { ...MY_WEEK, buff: { effect: "coachMultiplier", multiplier: 3 } } } });
    expect([now.lineupBuff, now.week?.buff]).toEqual([undefined, undefined]);
    expect(now.lineup).toHaveLength(7);
    expect(logged).toHaveBeenCalledWith("The season has no coachMultiplier buff.");
  });

  test("a series live: its score and game, and only his players in it", () => {
    expect(home({ played: played([reading], [LISTED]) })).toMatchObject({
      state: "live", live: { home: "GEN", away: "DK", score: [1, 0], game: 2, bestOf: 3 }, inSeries: [{ name: "Canyon", team: "GEN", points: 3 }], week: { points: 21 },
    });
    expect(home({ played: played([reading], [LISTED]) })).not.toHaveProperty("liveBuff");
    const double = home({ played: { ...played([reading], [LISTED]), week: { ...MY_WEEK, buff: { effect: "doubleCaptain", multiplier: 2 }, armband: { captain: "Faker", secondCaptain: "Zeus" } } } });
    expect(double.state === "live" && double.liveBuff?.effect).toBe("doubleCaptain");
  });

  test("#1059: before his first deadline, the region's live series and its week's series, with none of his players; nothing live, his lineup", () => {
    const playing = { gameweek: 3, games: shownWeek(GAMES, [reading], [LISTED], 2) };
    expect(home({ played: null, playing })).toMatchObject({ state: "live", live: { home: "GEN", away: "DK", score: [1, 0], game: 2 }, inSeries: [], series: { week: 3 }, week: null });
    expect(home({ played: null, playing })).not.toHaveProperty("liveBuff");
    expect(home({ played: null, playing: { gameweek: 3, games: shownWeek(GAMES, [], [], 2) } })).toMatchObject({ state: "idle", lineupWeek: 4, series: { week: 4 } });
  });

  test("the lineup Schedule marks is Home's: none while a series is live, between the splits, or with no week at all", () => {
    const reads = { played: played(), open: { week: WEEK, schedule: [NEXT_WEEK] }, onSale: ON_SALE, now: DEADLINE - 90 * MS_PER_MINUTE };
    expect(lineupOf(reads)).toMatchObject({ lineupWeek: 3, lineup: idle().lineup });
    expect(lineupOf({ ...reads, played: played([], [], true) })).toMatchObject({ lineupWeek: 4 });
    for (const none of [{ played: played([reading], [LISTED]) }, { between: { gameweek: 3, over: "Split 1", next: null, teams: [] } }, { played: null, open: null }]) expect(lineupOf({ ...reads, ...none })).toBeNull();
  });
});

const server = vi.hoisted(() => ({ reads: {} as Record<string, unknown>, live: [] as unknown[], schedule: {} as Record<number, unknown> }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQueries: (queries: Record<string, unknown>) => Object.fromEntries(Object.keys(queries).map((id) => [id, TABLE])),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const { finished, gameweek } = args as { finished?: boolean; gameweek?: number };
    const name = getFunctionName(query).split(":")[1]!;
    if (name === "hasTeam") return true;
    if (name === "liveGames") return finished ? [] : server.live;
    if (name === "weekSchedule") return server.schedule[gameweek!] ?? [];
    return server.reads[name];
  },
  useMutation: () => async () => null,
}));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => {
    stubStorage(keptStorage() as Storage);
    Object.assign(server, {
      reads: { betweenSplits: null, homeFacts: OWN_FACTS, allManagers: { starFlop, managers }, myWeekPoints: MINE, playedGames: GAMES, weekFigures: FIGURES, myWeek: WEEK, frontDoor: { picks: ON_SALE, teams: [] }, myLeagues: { leagues: LEAGUES }, myFollowing: { followCap: 50, following: [], waiting: [], requests: [], followers: [], blocked: [] }, followedWeeks: null, myCheers: null, streamList: STORED_STREAMS, newsList: [] },
      live: [],
      schedule: { 4: [NEXT_WEEK] },
    });
  });
  const markup = () => htmlAt(PATHS.home, { ...NO_SIGN_IN, signedIn: true });
  const page = async () => plain(await markup());

  test("his own team, lineup, series, deadline, week and leagues, with nothing of the made-up season", async () => {
    const out = await page();
    expectInOrder(out, [
      ...["Sam's Nine", "Week 3", "18", "Not final", "Average", "21", "Highest", "44", "Week 4 deadline", "1h30m", "Free transfers", "1"],
      ...["Week 3 lineup", "Zeus", "Bench", "Bidi"],
      ...["Star", "Kiin", "Flop", "Faker", "Next deadlines", `${splitName(2)} Week 6`],
      ...["Week 3 series", "HLE", "2", "KT", "T1 supporters"],
      ...["Following", "Following ›", "You follow no one"],
    ]);
    for (const made of [HOME_LIVE.team, "Requests", "Most captained", "Cheer or jeer"]) expect(out).not.toContain(made);
    expect(await markup()).toMatch(/href="\/manager\/e1\?week=3"[^>]*>.*?Highest/);
  });

  test("spec/03: once transfers reopen, the slots are empty until a team is saved for the new split, never the wiped one", async () => {
    Object.assign(server.reads, { playedGames: { ...GAMES, final: true }, myWeek: { ...WEEK, split: 2, startsAnew: true } });
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "Week 3", "Week 4 lineup", "Top", "Coach", "Bench"]);
    expect(out).not.toMatch(/Zeus|Bidi/);
  });

  test("nine picked for the new split and not saved fill the lineup, tagged Not saved with no Captain; part-picked, the slots stay empty", async () => {
    Object.assign(server.reads, { playedGames: { ...GAMES, final: true }, myWeek: { ...WEEK, split: 2, startsAnew: true } });
    const keep = (squad: typeof WEEK.squad) => stubStorage(keptStorage({ [GUEST_SQUAD_KEY]: JSON.stringify({ competitionId: COMPETITION_ID, squad }) }) as Storage);
    const onSale = [...ON_SALE, { ...cuzz!, won: 10_500_000, name: "Cuzz" }];
    server.reads.frontDoor = { picks: onSale, teams: [] };
    keep(WEEK.squad);
    expectInOrder(await page(), ["Pick your squad", "Week 4 lineup", "Not saved", "Zeus", "Bench", "Bidi", "Cuzz"]);
    const waiting = idle({ played: null, open: { week: { ...WEEK, startsAnew: true }, schedule: [NEXT_WEEK] }, onSale, kept: WEEK.squad });
    expect(waiting.lineup.map(({ mark }) => mark)).toEqual(Array(7).fill(undefined));
    // One who has left the list leaves eight.
    server.reads.frontDoor = { picks: ON_SALE, teams: [] };
    expect(await page()).not.toMatch(/Not saved|Zeus/);
    server.reads.frontDoor = { picks: onSale, teams: [] };
    keep({ ...WEEK.squad, bench: [] });
    expect(await page()).not.toMatch(/Not saved|Zeus/);
    // Once a team is saved, the server's is shown and never the browser's.
    keep(WEEK.squad);
    server.reads.myWeek = { ...WEEK, split: 2 };
    expect(await page()).not.toContain("Not saved");
  });

  test("with no team saved for the split, Pick your squad is the head's and the foot bar's one key; once one is saved, Pick Team and Transfers", async () => {
    const keysIn = async () => [...(await markup()).matchAll(/<button[^>]*>(Pick your squad|Pick Team|Transfers)<\/button>/g)].map(([, word]) => word);
    Object.assign(server.reads, { playedGames: { ...GAMES, final: true }, myWeek: { ...WEEK, split: 2, startsAnew: true } });
    expect(await keysIn()).toEqual(["Pick your squad", "Pick your squad"]);
    server.reads.myWeek = { ...WEEK, split: 2 };
    expect(await keysIn()).toEqual(["Pick Team", "Transfers", "Pick Team", "Transfers"]);
  });

  test("#1212: left open on the break, as transfers open it is Pick your squad alone, though the server's last answer still has them shut", async () => {
    const opensAt = DEADLINE + 16 * MS_PER_DAY;
    const at = (now: number) => {
      server.reads.betweenSplits = { simNow: now, split: 1, name: "Split 1", gameweek: 3, next: { split: 2, name: "Split 2", opensAt, deadline: opensAt + 14 * MS_PER_DAY }, teams: [] };
      Object.assign(server.reads, { homeFacts: { ...FACTS, simNow: now }, playedGames: { ...GAMES, final: true }, myWeek: { ...WEEK, split: 2, startsAnew: true, transfers: { ...WEEK.transfers, opensAt, opensSplit: true } } });
      return markup();
    };
    const keys = (out: string) => [...out.matchAll(/<button[^>]*>(Pick your squad|Pick Team|Transfers)<\/button>/g)].map(([, word]) => word);
    const opened = await at(opensAt);
    expect(keys(opened)).toEqual(["Pick your squad", "Pick your squad"]);
    expect(plain(opened)).not.toContain("Split 1 is over");
    const before = await at(opensAt - MS_PER_MINUTE);
    expect(plain(before)).toContain("Split 1 is over");
    expect(keys(before)).toEqual([]);
  });

  test("between the splits: when transfers open, the next split's first deadlines, the season's points and the last week", async () => {
    const opensAt = DEADLINE + 16 * MS_PER_DAY;
    server.reads.betweenSplits = { simNow: opensAt - 9 * MS_PER_DAY, split: 1, name: "Split 1", gameweek: 3, next: { split: 2, name: "Split 2", opensAt, deadline: opensAt + 14 * MS_PER_DAY }, teams: [] };
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "Split 2 deadlines", "Week 6", "19 Feb", "Split 1 is over", "Transfers open", "5 Feb", "9d", "Season points", "0", "Week 3", "Average", "18", "All managers", "Star", "Kiin", "Leagues", "T1 supporters"]);
    // Nothing to work to: no lineup, series, free transfers or keys, and none of Split 1's deadlines.
    expect(out).not.toMatch(/lineup|Week 3 series|Free transfers|Next deadlines|Week 4|Week 5/);
    expect(await markup()).not.toMatch(/class="foot-bar|home__keys/);
  });

  test("between the splits with no dates out, only that the split is over", async () => {
    server.reads.betweenSplits = { simNow: null, split: 1, name: "Split 1", gameweek: 3, next: null, teams: [] };
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "Split 1 is over", "Season points", "Week 3"]);
    expect(out).not.toMatch(/Transfers open|deadlines/);
  });

  test("a series live: the stream, its score, and his players in it", async () => {
    server.live = [reading];
    server.schedule = { 3: [LISTED], 4: [NEXT_WEEK] };
    expectInOrder(await page(), ["GEN", "1–0", "DK", "Game 2 · Best of 3", "Streams", "Your players", "Canyon", "3", "Week 3 series"]);
    expect(await markup()).toMatch(/src="https:\/\/player\.twitch\.tv\/\?channel=lck&amp;parent=[^"]*muted=true"/);
  });

  test("before his first deadline: the lineup he picked and no points panel", async () => {
    server.reads.myWeekPoints = { ...MINE, weeks: null, week: null };
    const out = await page();
    expectInOrder(out, ["Sam's Nine", "Week 4 deadline", "Week 4 lineup", "Week 4 series"]);
    expect(out).not.toContain("Average");
  });

  test("#1059: before his first deadline with a series live, the stream and its score, and none of his players", async () => {
    server.reads.myWeekPoints = { ...MINE, weeks: null, week: null };
    server.live = [reading];
    server.schedule = { 3: [LISTED], 4: [NEXT_WEEK] };
    const out = await page();
    expectInOrder(out, ["GEN", "1–0", "DK", "Game 2 · Best of 3", "Streams", "Week 3 series"]);
    expect(out).not.toMatch(/Your players|Average/);
    expect(await markup()).toMatch(/src="https:\/\/player\.twitch\.tv\/\?channel=lck&amp;parent=[^"]*muted=true"/);
  });

  test("after the season's last deadline: his last week, with no countdown", async () => {
    Object.assign(server.reads, { myWeek: null, frontDoor: null, playedGames: { ...GAMES, final: true } });
    const out = await page();
    expectInOrder(out, ["Week 3", "Final", "Week 3 lineup", "Week 3 series"]);
    expect(out).not.toContain("deadline");
  });

  test("Following shows a manager you follow, with the cheer key once a line is approved, and what you sent", async () => {
    const minji = { entry: "minji" as Id<"entries">, team: "Minji's Mains" };
    const cheers = { gameweek: 3, open: true, received: [], more: false, sent: [] as object[] };
    const followed = { gameweek: 3, latest: 3, deadline: WEDNESDAY - MS_PER_DAY, managers: [{ ...minji, squad: WEEK.squad, armband: { captain: "Faker" }, buff: null, buffName: null, hits: 0, transfers: [] }], names: [], rules: { captainMultiplier: 1.5, hitPoints: 6, bestGames: 2 } };
    Object.assign(server.reads, { myFollowing: { followCap: 50, following: [minji], waiting: [], requests: [], followers: [], blocked: [] }, followedWeeks: followed, myCheers: cheers });
    const row = ["Following", "Week 3", "Not final", "Minji's Mains", "HLE", "T1", "24"];
    expectInOrder(await page(), [...row, "Cheer / Jeer"]);
    server.reads.myCheers = { ...cheers, sent: [{ entry: minji.entry, kind: "jeer" }] };
    expectInOrder(await page(), [...row, "Jeer sent"]);
    server.reads.myCheers = { ...cheers, open: false };
    const shut = await page();
    expectInOrder(shut, row);
    expect(shut).not.toContain("Cheer / Jeer");
  });

  test("Following is always there with its way to the page: with no one followed and a request waiting, and with no finished series yet (#1053)", async () => {
    const minji = { entry: "minji" as Id<"entries">, team: "Minji's Mains" };
    const lists = { followCap: 50, following: [], waiting: [], requests: [], followers: [], blocked: [] };
    const card = async () => (await markup()).match(/<section[^>]*home__following.*?<\/section>/)?.[0] ?? "";
    const links = (out: string) => [...out.matchAll(/<a[^>]*href="\/following"[^>]*>(.*?)<\/a>/g)].map(([, words]) => words);

    server.reads.myFollowing = { ...lists, requests: [minji] };
    const asked = await card();
    expect(links(asked)).toEqual(["Following ›", "Requests 1 ›"]);
    expect(plain(asked)).toContain("You follow no one");

    server.reads.myFollowing = { ...lists, following: [minji] };
    const early = await card();
    expect(links(early)).toEqual(["Following ›"]);
    expect(plain(early)).toContain("No series yet");
    expect(plain(early)).not.toContain("You follow no one");
  });

  test("it loads until every read is in", async () => {
    for (const read of ["homeFacts", "allManagers", "myWeekPoints", "myWeek", "frontDoor", "myLeagues", "weekFigures", "playedGames", "myFollowing", "followedWeeks", "myCheers", "streamList", "newsList"]) {
      const held = server.reads[read];
      server.reads[read] = undefined;
      expect(await markup(), read).toContain("state-loading__bar");
      server.reads[read] = held;
    }
  });
});
