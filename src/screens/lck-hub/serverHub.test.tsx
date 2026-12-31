// @vitest-environment node
// Schedule on a deployment (spec/12, LCK hub): the season's series by stage and week, the standings worked from
// them, and each team's roster.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { ListedSeries, ScheduleSeries, SeasonSchedule } from "../../../convex/gameweeks/seasonSchedule";
import { MS_PER_DAY, MS_PER_HOUR } from "../../../shared/time";
import type { StageRounds } from "../../../shared/region";
import rounds2026 from "../../../data/lck/2026/rounds-2026.json";
import schedule2026 from "../../../data/lck/2026/schedule-2026.json";
import season2026 from "../../../data/lck/2026/season-2026.json";
import { academyOf } from "../../fixtures/competition";
import { NO_SIGN_IN } from "../../parts";
import { PATHS } from "../../paths";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { faker, WEEK as OPEN } from "../../testing/serverWeek";
import { heldKeys } from "../../server/card";
import { datesOf, hubOf, rowsOf, standingsOf } from "./server";
import { startHub } from "./hubState";
import { WORDS } from "./words";

const LONDON = "Europe/London";
/** Wednesday 1 April 2026, 9:00am in London: Week 1's first series, its deadline 15 minutes before. */
const WED = Date.parse("2026-04-01T08:00:00Z");
const DEADLINE = WED - MS_PER_HOUR / 4;
const WEEK = 7 * MS_PER_DAY;

const row = (id: string, gameweek: number, startsAt: number, teams: [string, string], score: [number, number] | null): ScheduleSeries => ({ id, gameweek, startsAt, teams, score });
const SERIES = [
  row("a", 1, WED, ["HLE", "BRO"], [2, 0]),
  row("b", 1, WED + 2 * MS_PER_HOUR, ["KT", "T1"], [1, 2]),
  row("c", 1, WED + 4 * MS_PER_DAY, ["BRO", "T1"], null),
  row("d", 2, WED + WEEK, ["HLE", "KT"], null),
];
const READ: SeasonSchedule = {
  split: 1,
  gameweek: 1,
  deadline: DEADLINE + WEEK,
  nextDeadline: null,
  stages: [
    { name: "Rounds 1-2", split: 1, startsAt: DEADLINE, gameweeks: [1, 2] },
    { name: "Road to MSI", split: 1, startsAt: Date.parse("2026-06-06T07:45:00Z"), gameweeks: [3] },
  ],
  series: SERIES,
  listed: [],
  simNow: WED + MS_PER_DAY,
};
const ROSTERS = [
  { team: "T1", picks: [{ id: "T1", teamId: "T1", role: "coach" as const, won: 7_000_000, name: "kkOma" }, { id: "Smash", teamId: "T1", role: "bot" as const, won: 8_000_000, name: "Smash" }, { id: "Peyz", teamId: "T1", role: "bot" as const, won: 15_000_000, name: "Peyz" }, { id: "Doran", teamId: "T1", role: "top" as const, won: 12_500_000, name: "Doran" }, { id: "Haru", teamId: "T1", role: "top" as const, won: 5_000_000, name: "Haru", academy: true as const }] },
  { team: "KT", picks: [{ id: "Bdd", teamId: "KT", role: "mid" as const, won: 14_000_000, name: "Bdd" }] },
];
const hub = (read: Partial<SeasonSchedule> = {}) => hubOf({ ...READ, ...read }, ROSTERS, READ.simNow!, LONDON);

describe("the reads as the page's shapes", () => {
  test("a week's series still to finish are Fixtures and those over Results, each in the reader's zone", () => {
    const [stage] = hub().stages;
    expect(stage!.fixtures).toEqual([
      { week: 1, label: "Week 1", dates: "1–5 Apr", bestOf: 3, series: [{ id: "c", day: "Sun 5 Apr", local: "9:00am", home: "BRO", away: "T1" }] },
      { week: 2, label: "Week 2", dates: "8 Apr", series: [{ id: "d", day: "Wed 8 Apr", local: "9:00am", home: "HLE", away: "KT" }] },
    ]);
    expect(stage!.results.map(({ label, series }) => [label, series.map(({ id, score }) => [id, score])])).toEqual([["Week 1", [["a", [2, 0]], ["b", [1, 2]]]]]);
  });

  test("a stage yet to start says when, and the page opens on the one being played", () => {
    expect(hub().stages.map(({ starts }) => starts)).toEqual([undefined, "Sat 6 Jun"]);
    expect(startHub(hub()).stage).toBe(0);
    expect(startHub(hub({ gameweek: 3 })).stage).toBe(1);
  });

  describe("a knockout stage's rounds (Craig, 31 Dec 2026)", () => {
    const withRounds = (rounds: StageRounds[], read: Partial<SeasonSchedule> = {}, now = READ.simNow!) => hubOf({ ...READ, ...read }, ROSTERS, now, LONDON, null, undefined, undefined, rounds).stages;
    const MSI: StageRounds = { name: "Road to MSI", bestOf: 5, matches: [{ round: "Round 1", start: "2026-06-06T08:00:00Z" }, { round: "Round 2", start: "2026-06-07T08:00:00Z" }] };
    const LEC: StageRounds = { name: "Playoffs", bestOf: 5, from: "2027-02-27", matches: [{ round: "WB Round 1" }, { round: "Final", day: "2027-03-14" }] };

    test("a stage yet to start lists its matches by round, in the reader's zone; one begun doesn't", () => {
      expect(withRounds([MSI])[1]!.rounds).toEqual({ bestOf: 5, matches: [{ round: "Round 1", day: "Sat 6 Jun", local: "9:00am" }, { round: "Round 2", day: "Sun 7 Jun", local: "9:00am" }] });
      expect(withRounds([MSI], {}, Date.parse("2026-06-06T09:00:00Z"))[1]!.rounds).toBeUndefined();
    });

    test("a stage the server has no weeks for shows from its own dates until its first day, a match with no day showing none", () => {
      expect(withRounds([LEC]).at(-1)).toMatchObject({ name: "Playoffs", starts: "Sat 27 Feb", rounds: { matches: [{ round: "WB Round 1" }, { round: "Final", day: "Sun 14 Mar" }] } });
      expect(withRounds([LEC], {}, Date.parse("2027-03-01T00:00:00Z")).map(({ name }) => name)).not.toContain("Playoffs");
    });

    test("the 2026 file's starts are the schedule's own, one for each knockout series", () => {
      const starts = schedule2026.series.filter(({ id }) => /Road to MSI|Season Play/.test(id)).map(({ start }) => start);
      expect(rounds2026.stages.flatMap(({ matches }) => matches.map(({ start }) => start))).toEqual(starts);
      expect(rounds2026.stages.every(({ name }) => season2026.stages.some((stage) => stage.name === name))).toBe(true);
    });
  });

  test("the standings: series won, then lost, then games; a team yet to play is on 0", () => {
    expect(hub().stages[0]!.groups[0]!.rows).toEqual([
      { team: "HLE", won: 1, lost: 0, setsWon: 2, setsLost: 0, last5: ["W"] },
      { team: "T1", won: 1, lost: 0, setsWon: 2, setsLost: 1, last5: ["W"] },
      { team: "KT", won: 0, lost: 1, setsWon: 1, setsLost: 2, last5: ["L"] },
      { team: "BRO", won: 0, lost: 1, setsWon: 0, setsLost: 2, last5: ["L"] },
    ]);
    const six = Array.from({ length: 6 }, (_, i) => row(`s${i}`, 1, WED + i * MS_PER_DAY, ["T1", "KT"], i === 0 ? [0, 2] : [2, 0]));
    expect(standingsOf(six).map(({ team, won, lost, last5 }) => [team, won, lost, last5.join("")])).toEqual([["T1", 5, 1, "WWWWW"], ["KT", 1, 5, "LLLLL"]]);
  });

  test("a team's record on Fixtures carries on through its split's stages and starts again in the next split (Craig, 30 Dec 2026)", () => {
    const later = { name: "Split 2", split: 2, startsAt: DEADLINE + 20 * WEEK, gameweeks: [4] };
    const stages = hub({ stages: [...READ.stages, later], series: [...SERIES, row("e", 3, WED + 9 * WEEK, ["T1", "HLE"], null), row("f", 4, WED + 20 * WEEK, ["T1", "KT"], null)] }).stages;
    expect(stages.map(({ records }) => records.T1)).toEqual([[1, 0], [1, 0], [0, 0]]);
    expect(stages[1]!.groups[0]!.rows.find(({ team }) => team === "T1")).toMatchObject({ won: 0, lost: 0 });
  });

  test("the league page's series joins its stored one, and one it alone has stands with the page's score", () => {
    const page = (id: string, startsAt: number, teams: [string, string], more: Partial<ListedSeries> = {}): ListedSeries => ({ id, gameweek: 1, startsAt, teams, over: false, ...more });
    const rows = rowsOf({
      series: [SERIES[0]!],
      listed: [page("m1", WED - MS_PER_HOUR, ["BRO", "HLE"], { bestOf: 5 }), page("m2", WED + MS_PER_DAY, ["DK", "NS"], { over: true, wins: [0, 2], bestOf: 3 }), page("m3", WED + 2 * MS_PER_DAY, ["DK", "T1"], { wins: [1, 0], bestOf: 3 })],
    });
    expect(rows.map(({ id, score, bestOf }) => [id, score, bestOf])).toEqual([["a", [2, 0], 5], ["m2", [0, 2], 3], ["m3", null, 3]]);
  });

  test("a series moved to a later day is one row on its stored start, counted once in the table (#1199)", () => {
    const friday = WED + 2 * MS_PER_DAY;
    const rows = rowsOf({
      series: [{ ...row("s", 1, WED, ["T1", "GEN"], [1, 2]), listedAs: "m1" }],
      listed: [{ id: "m1", gameweek: 1, startsAt: friday, teams: ["T1", "GEN"], wins: [1, 2], bestOf: 3, over: true }],
    });
    expect(rows.map(({ id, startsAt, score, bestOf }) => [id, startsAt, score, bestOf])).toEqual([["s", WED, [1, 2], 3]]);
    expect(standingsOf(rows).map(({ team, won, lost, setsWon, setsLost }) => [team, won, lost, setsWon, setsLost])).toEqual([["GEN", 1, 0, 2, 1], ["T1", 0, 1, 1, 2]]);
  });

  test("a series halted and moved to a later day is one row on that day until it is over, keeping its id and week (#1262)", () => {
    const friday = WED + 2 * MS_PER_DAY;
    const halted = { ...row("s", 1, WED, ["T1", "GEN"], null), listedAs: "m1" };
    const listing: ListedSeries = { id: "m1", gameweek: 2, startsAt: friday, teams: ["T1", "GEN"], bestOf: 3, over: false };
    expect(rowsOf({ series: [halted], listed: [listing] }).map(({ id, gameweek, startsAt, score }) => [id, gameweek, startsAt, score])).toEqual([["s", 1, friday, null]]);
    const fixtures = hub({ series: [halted], listed: [listing] }).stages[0]!.fixtures;
    expect(fixtures.flatMap(({ series }) => series.map(({ id, day }) => [id, day]))).toEqual([["s", "Fri 3 Apr"]]);
  });

  test("a week's length shows only where its series agree, and its days as a range", () => {
    const five = { ...SERIES[1]!, score: [2, 3] as [number, number] };
    expect(hub({ series: [SERIES[0]!, five] }).stages[0]!.results[0]).not.toHaveProperty("bestOf");
    expect([datesOf("30 Dec", "3 Jan"), datesOf("20 Jan", "24 Jan"), datesOf("9 Jun", "9 Jun")]).toEqual(["30 Dec–3 Jan", "20–24 Jan", "9 Jun"]);
  });

  test("a roster is in role order, the dearest first in a role, the coach by name last; its academy players stand beside it (spec/12, Teams)", () => {
    expect(hub().teams[0]).toEqual({
      team: "T1",
      lck: { name: "T1", league: "LCK", members: [
        { id: "doran", name: "Doran", role: "top", priceWon: 12_500_000 }, { id: "peyz", name: "Peyz", role: "bot", priceWon: 15_000_000 },
        { id: "smash", name: "Smash", role: "bot", priceWon: 8_000_000 }, { id: "t1", name: "kkOma", role: "coach", priceWon: 7_000_000 },
      ] },
      academy: { name: "T1 Esports Academy", league: "LCK CL", members: [{ id: "haru", name: "Haru", role: "top", priceWon: 5_000_000 }] },
    });
    expect(hub().teams[1]!.academy).toBeUndefined();
  });

  test("your own on a roster are the nine you hold, and nobody is yours with no team (What binds 6)", () => {
    const yours = (...rest: [ReadonlySet<string>?]) => hubOf(READ, ROSTERS, READ.simNow!, LONDON, null, undefined, ...rest).teams.flatMap(({ lck, academy }) => [...lck.members, ...(academy?.members ?? [])]).filter((member) => member.mine).map((member) => member.name);
    expect(yours(heldKeys(OPEN))).toEqual(["kkOma", "Bdd"]);
    expect(yours()).toEqual([]);
  });

  test("your starters mark their week's series as Home's lineup holds them: a Flex by the role he plays, the Captain's C (approved/lck-hub/, What binds 8)", () => {
    const lineup = [
      { slot: "top" as const, name: "Doran", team: "T1", mark: "C" as const, opponents: [] },
      { slot: "flex" as const, plays: "mid" as const, name: "Bdd", team: "KT", opponents: [] },
    ];
    expect(hubOf(READ, ROSTERS, READ.simNow!, LONDON, { lineupWeek: 2, lineup }).yours).toEqual({
      stage: 0,
      week: "Week 2",
      starters: [{ team: "T1", name: "Doran", role: "top", captain: true }, { team: "KT", name: "Bdd", role: "mid" }],
    });
    // A new split's team not yet picked, or a week no stage holds: nothing to mark.
    expect(hubOf(READ, ROSTERS, READ.simNow!, LONDON, { lineupWeek: 2, lineup: [] }).yours).toBeUndefined();
    expect(hubOf(READ, ROSTERS, READ.simNow!, LONDON, { lineupWeek: 9, lineup }).yours).toBeUndefined();
    expect(hub().yours).toBeUndefined();
  });

  test("a starter who may not play carries his flag and its day, for his lineup's week still to come (What binds 8; #1095)", () => {
    const lineup = [{ slot: "top" as const, name: "Doran", team: "T1", opponents: [] }, { slot: "mid" as const, name: "Bdd", team: "KT", opponents: [] }];
    const asked: [number, string[]][] = [];
    const doubtsIn = (gameweek: number, toCome: readonly ScheduleSeries[]) => {
      asked.push([gameweek, toCome.map(({ id }) => id)]);
      return [{ name: "Doran", team: "T1", role: "top" as const, flag: "Not starting", note: "Sun" }];
    };
    const yours = hubOf(READ, ROSTERS, READ.simNow!, LONDON, { lineupWeek: 1, lineup }, doubtsIn).yours;
    expect(asked).toEqual([[1, ["c"]]]);
    expect(yours!.starters.map(({ name, news }) => [name, news])).toEqual([["Doran", { flag: "Not starting", day: "Sun" }], ["Bdd", undefined]]);
  });

  test("the LEC, which names no academy, has no academy column", () => {
    expect(academyOf("T1", "lck")).toEqual({ name: "T1 Esports Academy", league: "LCK CL" });
    expect(academyOf("G2", "lec")).toBeUndefined();
  });
});

const server = vi.hoisted(() => ({ schedule: undefined as unknown, rosters: undefined as unknown, team: undefined as unknown, open: null as unknown, news: [] as unknown, signedIn: false }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":seasonSchedule")) return server.schedule;
    if (name.endsWith(":teamRosters")) return server.rosters;
    if (name.endsWith(":myWeekPoints")) return server.team;
    if (name.endsWith(":frontDoor")) return { picks: [] };
    if (name.endsWith(":myWeek")) return server.open;
    if (name.endsWith(":newsList")) return server.news;
    // No break between splits.
    if (name.endsWith(":betweenSplits")) return null;
    throw new Error(`The test serves no ${name}.`);
  },
}));
vi.mock("../../parts", async (actual) => ({
  ...(await actual<typeof import("../../parts")>()),
  useSignIn: () => ({ ...NO_SIGN_IN, signedIn: server.signedIn }),
  useZone: () => LONDON,
}));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => Object.assign(server, { schedule: READ, rosters: ROSTERS, team: undefined, open: null, news: [], signedIn: false }));
  const page = async (search = "") => plain(await htmlAt(`${PATHS.hub}${search}`));

  test("a visitor sees the season's own weeks, counting down by the sim's clock, and none of the made-up ones", async () => {
    const out = await page();
    expectInOrder(out, ["LCK Cup", "Wed 8 Apr 8:45am", "5d 23h 45m", "Rounds 1-2", "Road to MSI", "Week 1", "1–5 Apr · Best of 3", "0–1", "BRO", "9:00am", "T1", "1–0"]);
    expect(out).not.toContain("Baron group");
    expect(out).not.toContain("Sheep Esports");
  });

  test("a manager's team name is on it", async () => {
    Object.assign(server, { signedIn: true, team: { teamName: "TSM Fans", week: null } });
    expect(await page()).toContain("TSM Fans");
  });

  test("a flagged starter's warning is on his flagged series in the open week, and no other (#1095)", async () => {
    const T1_KT = { ...SERIES[2]!, id: "e", gameweek: 1, startsAt: WED + 2 * MS_PER_DAY, teams: ["T1", "KT"] as [string, string] };
    const flag = { teams: ["BRO", "T1"], startsAt: SERIES[2]!.startsAt };
    Object.assign(server, {
      signedIn: true, team: { teamName: "TSM Fans", week: null }, open: { ...OPEN, gameweek: 1 },
      schedule: { ...READ, series: [...SERIES, T1_KT] }, news: [{ key: "player:Faker", pick: faker, line: "Benched for Sunday", flag }],
    });
    const warnings = async () => (await htmlAt(PATHS.hub)).match(/role="img" aria-label="[^"]*Not starting"/g) ?? [];
    expect(await warnings()).toHaveLength(1);
    expectInOrder(await htmlAt(PATHS.hub), ["Fri", "Faker", "Sun", "Not starting"]);
    server.news = [];
    expect(await warnings()).toEqual([]);
  });

  test("Results, Standings and Teams read the same season", async () => {
    expectInOrder(await page("?tab=Results"), ["Week 1", "HLE", "2–0", "BRO", "KT", "1–2", "T1"]);
    expectInOrder(await page("?tab=Standings"), ["Rounds 1-2", "HLE", "T1", "KT", "BRO"]);
    expectInOrder(await page("?tab=Teams&team=T1"), ["Doran", "Peyz", "Smash", "kkOma", "T1 Esports Academy", "LCK CL", "Haru"]);
  });

  test("Teams marks the players and the coach a manager holds, off the week the page already reads", async () => {
    const mine = async (team: string) => (await htmlAt(`${PATHS.hub}?tab=Teams&team=${team}`)).split("<li ").filter((row) => row.includes("squad-table__row--mine")).map((row) => row.match(/squad-table__nick">([^<]+)</)?.[1]);
    expect(await mine("T1")).toEqual([]);
    Object.assign(server, { signedIn: true, team: { teamName: "TSM Fans", week: null }, open: OPEN });
    expect(await mine("T1")).toEqual(["kkOma"]);
    expect(await mine("KT")).toEqual(["Bdd"]);
  });

  test("a stage with nothing on a tab says why: not started, no results yet, no fixtures left", async () => {
    expect(await page("?stage=1")).toContain("Starts Sat 6 Jun");
    server.schedule = { ...READ, series: [SERIES[2]!] };
    expect(await page("?tab=Results")).toContain(WORDS.noResults);
    server.schedule = { ...READ, series: [SERIES[0]!] };
    expect(await page()).toContain(WORDS.noFixtures);
  });

  test("loading shows no made-up series, and with no season stored the page says so", async () => {
    server.schedule = undefined;
    expect(await page()).not.toContain("T1");
    server.schedule = null;
    expect(await page()).toContain(WORDS.noSeries);
  });
});
