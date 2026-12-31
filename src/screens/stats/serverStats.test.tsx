// @vitest-environment node
// Stats on a deployment (spec/12, Stats): the season's players and coaches from the server's weekly counts.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { NO_SIGN_IN, NONE } from "../../parts";
import { MS_PER_HOUR } from "../../../shared/time";
import { PATHS } from "../../paths";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { captainsOf, spansOf, statsRowsOf } from "./server";
import { COACHES, PLAYERS, SEASON } from "./stats";

const NONE_HELD = new Set<string>();
const on = (key: string, points: number, games: number, lines: Record<string, number>) => ({ key, points, games, series: 1, lines });
const READ: SeasonStats = {
  picks: [
    { id: "Bdd", teamId: "KT", role: "mid", won: 14_000_000, name: "Bdd", move: 200_000, form: 9.5, owned: 0.456 },
    { id: "Faker", teamId: "T1", role: "mid", won: 15_000_000, name: "Faker", move: 0, form: 4, owned: 0.3 },
    { id: "Guwon", teamId: "T1", role: "mid", won: 4_000_000, name: "Guwon", move: 0, form: 0, owned: 0 },
    { id: "KT", teamId: "KT", role: "coach", won: 6_000_000, name: "Score", move: 0, form: 5, owned: 0.1 },
  ],
  weeks: [
    { gameweek: 1, picks: [on("player:Bdd", 8, 2, { kills: 7, quadra: 1 }), on("player:Faker", 4, 3, { kills: 9 }), { ...on("coach:KT", 6, 2, { firstTower: 2 }), seriesWon: 1 }] },
    { gameweek: 2, picks: [on("player:Bdd", 11, 3, { kills: 4 }), { ...on("coach:KT", 4, 3, { drakes: 1 }), seriesWon: 0 }] },
  ],
};

describe("the server's season as the list", () => {
  test("the season adds up its weeks, and a week is its own", () => {
    const rows = (span: string) => statsRowsOf(READ, { tab: PLAYERS, span }, new Set(["player:Bdd"]));
    const bdd = (span: string) => rows(span).find((row) => row.id === "bdd")!;
    expect(bdd(SEASON)).toMatchObject({ role: "mid", priceM: 14, moveM: 0.2, ownedPct: 46, points: 19, games: 5, mine: true });
    expect(bdd(SEASON).lines).toMatchObject({ kills: 11, quadra: 1, steals: 0 });
    expect(bdd("week-2")).toMatchObject({ points: 11, games: 3, priceM: 14 });
    // The dearest first, one with no games listed all the same.
    expect(rows(SEASON).map((row) => [row.id, row.games])).toEqual([["faker", 3], ["bdd", 5], ["guwon", 0]]);
    expect(spansOf(READ).map(({ value, label }) => [value, label])).toEqual([[SEASON, "Season"], ["week-1", "Week 1"], ["week-2", "Week 2"]]);
  });

  test("a coach carries his series won and lost, and his team's lines", () => {
    const [score] = statsRowsOf(READ, { tab: COACHES, span: SEASON }, NONE_HELD);
    expect(score).toMatchObject({ id: "kt", name: "Score", role: "coach", series: [1, 1], points: 10 });
    expect(score!.lines).toEqual({ firstTower: 2, drakes: 1, barons: 0, elders: 0, quickWins: 0 });
  });
});

const server = vi.hoisted(() => ({ season: undefined as unknown, team: undefined as unknown, week: undefined as unknown, captains: undefined as unknown, signedIn: false }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    return name.endsWith(":tierPicksOf") ? server.captains : name.endsWith(":seasonStats") ? server.season : name.endsWith(":myWeek") ? server.week : server.team;
  },
}));
vi.mock("../../parts", async (actual) => ({ ...(await actual<typeof import("../../parts")>()), useSignIn: () => ({ ...NO_SIGN_IN, signedIn: server.signedIn }) }));

describe("the server's Captains by tier", () => {
  test("spec/08: the Captains tab names each tier's Captain and marks your tier, for the week counted; null before the count", () => {
    const buff = { name: "Double Captain", effect: "doubleCaptain" as const, share: 9 };
    const rows = [
      { tier: "challenger" as const, managers: 4, captain: { team: "GEN", role: "mid" as const, handle: "Chovy", name: "Chovy the Second", share: 61 }, buff },
      { tier: "iron" as const, managers: 0, captain: null, buff: null },
    ];
    expect(captainsOf({ gameweek: 2, rows, mine: "iron" })).toEqual({ week: 2, picks: [
      { tier: "challenger", captain: { player: { team: "GEN", id: "Chovy", name: "Chovy the Second" }, share: 61 }, buff, mine: false },
      { tier: "iron", captain: null, buff: null, mine: true },
    ] });
    expect(captainsOf(null)).toBeNull();
  });

  test("a Captain with no handle is an error, never a blank name", () => {
    const nameless = { tier: "gold" as const, captain: { team: "GEN", handle: null, name: "Chovy", share: 61 }, buff: null };
    expect(() => captainsOf({ gameweek: 2, rows: [nameless], mine: null } as unknown as Parameters<typeof captainsOf>[0])).toThrow("A tier's Captain from GEN has no handle");
  });
});

/** A manager's open week as the page reads it, on a sim's clock two days and three hours before the deadline. */
const NOW = Date.UTC(2027, 0, 11, 4, 45);
const WEEK = { sells: [], teamName: "TSM Fans", simNow: NOW, deadline: NOW + 51 * MS_PER_HOUR, nextDeadline: null };

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => Object.assign(server, { season: READ, team: undefined, week: undefined, captains: undefined, signedIn: false }));
  const page = async (search = "") => plain(await htmlAt(`${PATHS.stats}${search}`));

  test("a visitor sees the season's players by points, and none of the made-up ones", async () => {
    const out = await page();
    expectInOrder(out, ["Bdd", "19", "46%", "Faker", "Guwon", "1–3 of 3"]);
    expect(out).not.toContain("Chovy");
  });

  test("the address opens a week, a team or the coaches; a week or team it doesn't have opens as the page does", async () => {
    expect(await page("?span=week-1&team=T1")).toContain("1–2 of 2");
    expectInOrder(await page("?tab=Coaches"), ["Score", "10", "1–1"]);
    expect(await page("?span=week-9&team=GEN")).toContain("1–3 of 3");
  });

  test("Captains shows the last counted week by tier, with no filters; before the first count it says so (spec/08)", async () => {
    server.captains = { gameweek: 2, rows: [{ tier: "iron", managers: 1, captain: { team: "T1", role: "mid", handle: "Faker", name: "Faker", share: 100 }, buff: null }], mine: "iron" };
    const out = await page("?tab=Captains");
    expectInOrder(out, ["Week 2", "Iron", "Faker", "100%", NONE]);
    expect(out).not.toContain("Max price");
    server.captains = null;
    expect(await page("?tab=Captains")).toContain("No captains yet");
    server.captains = undefined;
    expect(await page("?tab=Captains")).not.toContain("No captains yet");
  });

  test("a manager's own squad carries the dot, and their team name is on the page", async () => {
    Object.assign(server, { signedIn: true, team: { teamName: "TSM Fans" }, week: { ...WEEK, sells: [{ id: "Faker", teamId: "T1", role: "mid", won: 1 }] } });
    const out = await htmlAt(PATHS.stats);
    expect(plain(out)).toContain("TSM Fans");
    const dots = (html: string) => html.split('aria-label="Your player"').length - 1;
    server.week = WEEK;
    expect(dots(out)).toBeGreaterThan(dots(await htmlAt(PATHS.stats)));
  });

  test("AC-917: the head counts down to a manager's next deadline; a visitor's has none", async () => {
    Object.assign(server, { signedIn: true, team: { teamName: "TSM Fans" }, week: WEEK });
    expectInOrder(await page(), ["Stats", "Deadline", "2d 3h 0m"]);
    Object.assign(server, { signedIn: false, team: undefined, week: undefined });
    expect(await page()).not.toContain("Deadline");
  });

  test("before the first deadline owned shows none; loading shows no made-up player; no season lists nobody", async () => {
    server.season = { picks: READ.picks.map((pick) => ({ ...pick, owned: null })), weeks: [] };
    expect(await page()).toContain(NONE);
    server.season = undefined;
    expect(await page()).not.toContain("Faker");
    server.season = null;
    expect(await page()).toContain("No players");
  });
});
